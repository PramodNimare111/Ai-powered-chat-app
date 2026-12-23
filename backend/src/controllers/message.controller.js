import cloudinary from "../lib/cloudinary.js";
import { emitToUser, isUserOnline } from "../lib/socket.js";
import Message from "../models/Message.js";
import User from "../models/User.js";
import mongoose from "mongoose";

const PUBLIC_USER_FIELDS = "_id fullName profilePic";

// Returns users ordered by the most recent conversation first; users with no
// messages yet follow alphabetically.
export const getAllContacts = async (req, res) => {
  try {
    const loggedInUserId = req.user._id;

    const lastMessageRows = await Message.aggregate([
      {
        $match: {
          $or: [{ senderId: loggedInUserId }, { receiverId: loggedInUserId }],
        },
      },
      {
        $project: {
          partnerId: {
            $cond: [{ $eq: ["$senderId", loggedInUserId] }, "$receiverId", "$senderId"],
          },
          createdAt: 1,
        },
      },
      { $group: { _id: "$partnerId", lastMessageAt: { $max: "$createdAt" } } },
    ]);

    const lastMessageByPartner = new Map(
      lastMessageRows.map((row) => [String(row._id), row.lastMessageAt])
    );

    const filteredUsers = await User.find({ _id: { $ne: loggedInUserId } })
      .select(PUBLIC_USER_FIELDS)
      .lean();

    filteredUsers.sort((a, b) => {
      const aLast = lastMessageByPartner.get(String(a._id));
      const bLast = lastMessageByPartner.get(String(b._id));

      if (aLast && bLast) return bLast.getTime() - aLast.getTime();
      if (aLast) return -1;
      if (bLast) return 1;
      return (a.fullName || "").localeCompare(b.fullName || "");
    });

    res.status(200).json(filteredUsers);
  } catch (error) {
    console.log("Error in getAllContacts:", error);
    res.status(500).json({ message: "Server error" });
  }
};

export const getMessagesByUserId = async (req, res) => {
  try {
    const myId = req.user._id;
    const { id: userToChatId } = req.params;

    if (!mongoose.isValidObjectId(userToChatId)) {
      return res.status(400).json({ message: "Invalid user id" });
    }

    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 100, 1), 200);
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);

    // fetch newest `limit` messages for the requested page, then return oldest-first
    const messages = await Message.find({
      $or: [
        { senderId: myId, receiverId: userToChatId },
        { senderId: userToChatId, receiverId: myId },
      ],
    })
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    messages.reverse();

    res.status(200).json(messages);
  } catch (error) {
    console.log("Error in getMessages controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const sendMessage = async (req, res) => {
  try {
    const { text, image } = req.body;
    const { id: receiverId } = req.params;
    const senderId = req.user._id;

    if (!mongoose.isValidObjectId(receiverId)) {
      return res.status(400).json({ message: "Invalid receiver id" });
    }

    if (!text && !image) {
      return res.status(400).json({ message: "Text or image is required." });
    }
    if (senderId.equals(receiverId)) {
      return res.status(400).json({ message: "Cannot send messages to yourself." });
    }

    const receiver = await User.findById(receiverId);
    if (!receiver) {
      return res.status(404).json({ message: "Receiver not found." });
    }

    let imageUrl;
    if (image) {
      const uploadResponse = await cloudinary.uploader.upload(image);
      imageUrl = uploadResponse.secure_url;
    }

    const newMessage = new Message({
      senderId,
      receiverId,
      text,
      image: imageUrl,
    });

    await newMessage.save();

    emitToUser(receiverId, "newMessage", newMessage);

    res.status(201).json(newMessage);

    // auto-reply: trigger only if receiver is offline and has auto-reply enabled
    if (!isUserOnline(receiverId) && receiver.autoReply?.isEnabled && receiver.autoReply?.message) {
      // small delay so it feels natural
      setTimeout(async () => {
        try {
          const autoReplyMessage = new Message({
            senderId: receiverId,
            receiverId: senderId,
            text: receiver.autoReply.message,
          });
          await autoReplyMessage.save();

          // deliver to sender's open tabs/devices
          emitToUser(senderId, "newMessage", autoReplyMessage);
        } catch (err) {
          console.log("Error sending auto-reply:", err.message);
        }
      }, 1500);
    }
  } catch (error) {
    console.log("Error in sendMessage controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getChatPartners = async (req, res) => {
  try {
    const loggedInUserId = req.user._id;

    // aggregation avoids loading every message into memory and keeps the
    // most recently active conversation first
    const partnerRows = await Message.aggregate([
      {
        $match: {
          $or: [{ senderId: loggedInUserId }, { receiverId: loggedInUserId }],
        },
      },
      {
        $project: {
          partnerId: {
            $cond: [{ $eq: ["$senderId", loggedInUserId] }, "$receiverId", "$senderId"],
          },
          createdAt: 1,
        },
      },
      { $group: { _id: "$partnerId", lastMessageAt: { $max: "$createdAt" } } },
      { $sort: { lastMessageAt: -1, _id: 1 } },
    ]);

    const chatPartnerIds = partnerRows.map((row) => row._id);
    const orderByPartnerId = new Map(chatPartnerIds.map((id, index) => [String(id), index]));

    const chatPartners = await User.find({ _id: { $in: chatPartnerIds } })
      .select(PUBLIC_USER_FIELDS)
      .lean();

    chatPartners.sort(
      (a, b) => orderByPartnerId.get(String(a._id)) - orderByPartnerId.get(String(b._id))
    );

    res.status(200).json(chatPartners);
  } catch (error) {
    console.error("Error in getChatPartners: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};
