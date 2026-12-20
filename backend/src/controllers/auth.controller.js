import User from "../models/User.js";
import Otp from "../models/Otp.js";
import bcrypt from "bcryptjs";
import { generateToken } from "../lib/utils.js";
import { ENV } from "../lib/env.js";
import { sendWelcomeEmail } from "../emails/emailHandlers.js";
import { createOtpEmailTemplate } from "../emails/emailTemplates.js";
import { sendMail } from "../lib/mailer.js";
import cloudinary from "../lib/cloudinary.js";
import {
  OTP_MAX_ATTEMPTS,
  OTP_MAX_REQUESTS_PER_WINDOW,
  OTP_REQUEST_WINDOW_MS,
  OTP_RESEND_COOLDOWN_MS,
  OTP_RESEND_COOLDOWN_SECONDS,
  OTP_TTL_MINUTES,
  OTP_TTL_MS,
  generateOtp,
  hashOtp,
  verifyOtpHash,
} from "../lib/otp.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_PURPOSE = "signup";

const normalizeEmail = (email) => String(email || "").trim().toLowerCase();
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// case-insensitive lookup so legacy accounts with mixed-case emails keep working
const findUserByEmail = (email) =>
  User.findOne({ email: { $regex: new RegExp(`^${escapeRegex(email)}$`, "i") } });

const validateSignupInput = ({ fullName, email, password }) => {
  if (typeof fullName !== "string" || typeof email !== "string" || typeof password !== "string") {
    return "All fields are required";
  }
  if (!fullName.trim() || !email.trim() || !password) {
    return "All fields are required";
  }
  if (fullName.trim().length > 80) {
    return "Full name must be 80 characters or less";
  }
  if (email.trim().length > 254 || !EMAIL_REGEX.test(email.trim())) {
    return "Invalid email";
  }
  if (password.length < 6) {
    return "Password must be at least 6 characters";
  }
  if (password.length > 128) {
    return "Password must be 128 characters or less";
  }
  return "";
};

// Step 1: validate details, generate a 6-digit code and email it
export const sendSignupOtp = async (req, res) => {
  try {
    const { fullName, email: rawEmail, password } = req.body || {};
    const validationError = validateSignupInput({ fullName, email: rawEmail, password });
    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    const email = normalizeEmail(rawEmail);
    const name = fullName.trim();

    if (await findUserByEmail(email)) {
      return res.status(400).json({ message: "Email already exists" });
    }

    const now = new Date();
    const existingOtp = await Otp.findOne({ email, purpose: OTP_PURPOSE });

    if (existingOtp) {
      const cooldownRemainingMs =
        existingOtp.lastSentAt.getTime() + OTP_RESEND_COOLDOWN_MS - now.getTime();
      if (cooldownRemainingMs > 0) {
        const retryAfter = Math.ceil(cooldownRemainingMs / 1000);
        return res.status(429).json({
          message: `Please wait ${retryAfter}s before requesting a new code`,
          retryAfter,
        });
      }

      const windowExpired =
        now.getTime() - existingOtp.windowStartedAt.getTime() >= OTP_REQUEST_WINDOW_MS;
      if (!windowExpired && existingOtp.requestCount >= OTP_MAX_REQUESTS_PER_WINDOW) {
        return res.status(429).json({
          message: "Too many verification codes requested. Please try again later.",
        });
      }
    }

    const otp = generateOtp();
    const otpHash = hashOtp(email, otp);
    const windowExpired =
      !existingOtp || now.getTime() - existingOtp.windowStartedAt.getTime() >= OTP_REQUEST_WINDOW_MS;

    await Otp.findOneAndUpdate(
      { email, purpose: OTP_PURPOSE },
      {
        $set: {
          otpHash,
          expiresAt: new Date(now.getTime() + OTP_TTL_MS),
          attempts: 0,
          lastSentAt: now,
          windowStartedAt: windowExpired ? now : existingOtp.windowStartedAt,
          requestCount: windowExpired ? 1 : existingOtp.requestCount + 1,
        },
      },
      { upsert: true, returnDocument: "after" }
    );

    let mailResult;
    try {
      mailResult = await sendMail({
        to: email,
        subject: `${otp} is your CueChat verification code`,
        html: createOtpEmailTemplate(name, otp, OTP_TTL_MINUTES),
        text: `Your CueChat verification code is ${otp}. It expires in ${OTP_TTL_MINUTES} minutes. If you didn't request this, you can ignore this email.`,
      });
    } catch (mailError) {
      console.error("Error sending signup OTP email:", mailError.message);
      // roll back the stored code so the user isn't stuck in a cooldown for an email that never arrived
      try {
        await Otp.deleteOne({ email, purpose: OTP_PURPOSE, otpHash });
      } catch {
        // ignore cleanup failure
      }

      if (mailError.code === "MAIL_NOT_CONFIGURED") {
        return res.status(503).json({
          message: "Email service is not configured. Please try again later.",
        });
      }
      return res.status(502).json({
        message: "Could not send verification email. Please try again later.",
      });
    }

    console.log(
      `Signup OTP email accepted by ${mailResult.provider}${mailResult.id ? ` (id: ${mailResult.id})` : ""}`
    );

    res.status(200).json({
      message: "Verification code sent",
      email,
      expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
      resendAfterSeconds: OTP_RESEND_COOLDOWN_SECONDS,
      // dev helper so the UI can tell the developer to look at the backend console
      devMode: mailResult.provider === "console",
    });
  } catch (error) {
    console.error("Error in sendSignupOtp:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

// Step 2: verify the code and create the account
export const verifySignupOtp = async (req, res) => {
  try {
    const { fullName, email: rawEmail, password, otp } = req.body || {};
    const validationError = validateSignupInput({ fullName, email: rawEmail, password });
    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    const code = typeof otp === "string" || typeof otp === "number" ? String(otp).trim() : "";
    if (!/^\d{6}$/.test(code)) {
      return res.status(400).json({ message: "Enter the 6-digit verification code" });
    }

    const email = normalizeEmail(rawEmail);

    if (await findUserByEmail(email)) {
      return res.status(400).json({ message: "Email already exists" });
    }

    const record = await Otp.findOne({ email, purpose: OTP_PURPOSE });
    if (!record) {
      return res.status(400).json({ message: "No active verification code. Please request a new one." });
    }
    if (record.expiresAt.getTime() <= Date.now()) {
      await Otp.deleteOne({ _id: record._id });
      return res.status(400).json({ message: "Verification code expired. Please request a new one." });
    }
    if (record.attempts >= OTP_MAX_ATTEMPTS) {
      await Otp.deleteOne({ _id: record._id });
      return res.status(429).json({ message: "Too many incorrect attempts. Please request a new code." });
    }

    if (!verifyOtpHash(email, code, record.otpHash)) {
      const updated = await Otp.findOneAndUpdate(
        { _id: record._id, attempts: record.attempts },
        { $inc: { attempts: 1 } },
        { returnDocument: "after" }
      );
      const attempts = updated?.attempts ?? record.attempts + 1;
      const remaining = Math.max(0, OTP_MAX_ATTEMPTS - attempts);

      if (remaining === 0) {
        await Otp.deleteOne({ _id: record._id });
        return res.status(429).json({
          message: "Too many incorrect attempts. Please request a new code.",
        });
      }

      return res.status(400).json({
        message: `Incorrect verification code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`,
      });
    }

    // single-use: consume the OTP atomically before creating the account
    const consumed = await Otp.findOneAndDelete({ _id: record._id, otpHash: record.otpHash });
    if (!consumed) {
      return res.status(400).json({
        message: "Verification code is no longer valid. Please request a new one.",
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    let savedUser;
    try {
      savedUser = await new User({
        fullName: fullName.trim(),
        email,
        password: hashedPassword,
      }).save();
    } catch (error) {
      if (error?.code === 11000) {
        return res.status(400).json({ message: "Email already exists" });
      }
      throw error;
    }

    generateToken(savedUser._id, res);

    res.status(201).json({
      _id: savedUser._id,
      fullName: savedUser.fullName,
      email: savedUser.email,
      profilePic: savedUser.profilePic,
    });

    try {
      await sendWelcomeEmail(savedUser.email, savedUser.fullName, ENV.CLIENT_URL);
    } catch (emailError) {
      console.error("Error sending welcome email:", emailError);
    }
  } catch (error) {
    console.error("Error in verifySignupOtp:", error);
    if (!res.headersSent) {
      res.status(500).json({ message: "Internal Server Error" });
    }
  }
};

export const login = async (req, res) => {
  const { email, password } = req.body || {};

  try {
    if (typeof email !== "string" || typeof password !== "string") {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await findUserByEmail(email.trim());
    if (!user) return res.status(400).json({ message: "Invalid credentials" });

    const isPasswordCorrect = await bcrypt.compare(password, user.password);
    if (!isPasswordCorrect) return res.status(400).json({ message: "Invalid credentials" });

    generateToken(user._id, res);
    res.status(200).json({
      _id: user._id,
      fullName: user.fullName,
      email: user.email,
      profilePic: user.profilePic,
    });
  } catch (error) {
    console.error("Error in login controller", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const logout = (_, res) => {
  res.cookie("jwt", "", { maxAge: 0 });
  res.status(200).json({ message: "Logout Successfully" });
};

export const updateProfile = async (req, res) => {
  try {
    const { profilePic } = req.body;

    if (!profilePic) {
      return res.status(400).json({
        message: "Profile pic is required",
      });
    }

    const userId = req.user._id;

    const uploadResponse = await cloudinary.uploader.upload(profilePic);

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { profilePic: uploadResponse.secure_url },
      { returnDocument: "after" }
    ).select("-password");

    res.status(200).json(updatedUser);
  } catch (error) {
    console.log("Error in update profile:", error);

    res.status(500).json({
      message: "Internal server error",
    });
  }
};

export const updateAutoReply = async (req, res) => {
  try {
    const { isEnabled, message } = req.body;
    const userId = req.user._id;

    const DEFAULT_AUTO_REPLY = "Hey! I'm currently unavailable. I'll get back to you soon.";

    // start from existing values (falling back to schema defaults for legacy users)
    const nextAutoReply = {
      isEnabled: req.user.autoReply?.isEnabled ?? false,
      message: req.user.autoReply?.message ?? DEFAULT_AUTO_REPLY,
    };

    if (isEnabled !== undefined) {
      if (typeof isEnabled !== "boolean") {
        return res.status(400).json({ message: "isEnabled must be a boolean" });
      }
      nextAutoReply.isEnabled = isEnabled;
    }

    if (message !== undefined) {
      if (typeof message !== "string") {
        return res.status(400).json({ message: "Auto-reply message must be a string" });
      }
      const trimmed = message.trim();
      if (!trimmed) {
        return res.status(400).json({ message: "Auto-reply message cannot be empty" });
      }
      if (trimmed.length > 300) {
        return res.status(400).json({ message: "Auto-reply message must be 300 characters or less" });
      }
      nextAutoReply.message = trimmed;
    }

    if (isEnabled === undefined && message === undefined) {
      return res.status(400).json({ message: "Nothing to update" });
    }

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      {
        $set: {
          "autoReply.isEnabled": nextAutoReply.isEnabled,
          "autoReply.message": nextAutoReply.message,
        },
      },
      { returnDocument: "after", runValidators: true }
    ).select("-password");

    res.status(200).json(updatedUser);
  } catch (error) {
    console.log("Error in updateAutoReply:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
