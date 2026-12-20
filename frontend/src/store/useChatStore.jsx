import { create } from "zustand";
import { axiosInstance } from "../lib/axios";
import toast from "react-hot-toast";
import useAuthStore from "./useAuthStore";

const MESSAGES_PAGE_SIZE = 100;

const useChatStore = create((set, get) => ({
  allContacts: [],
  chats: [],
  messages: [],
  activeTab: "chats",
  selectedUser: null,
  isUsersLoading: false,
  isMessagesLoading: false,
  isSoundEnabled: JSON.parse(localStorage.getItem("isSoundEnabled")) === true,
  replySuggestions: [],
  isLoadingSuggestions: false,
  messagePage: 1,
  hasMoreMessages: false,
  isLoadingOlder: false,

  reset: () =>
    set({
      allContacts: [],
      chats: [],
      messages: [],
      activeTab: "chats",
      selectedUser: null,
      isUsersLoading: false,
      isMessagesLoading: false,
      replySuggestions: [],
      isLoadingSuggestions: false,
      messagePage: 1,
      hasMoreMessages: false,
      isLoadingOlder: false,
    }),

  toggleSound: () => {
    localStorage.setItem("isSoundEnabled", !get().isSoundEnabled);
    set({ isSoundEnabled: !get().isSoundEnabled });
  },

  setActiveTab: (tab) => set({ activeTab: tab }),
  setSelectedUser: (selectedUser) => set({ selectedUser, replySuggestions: [] }),

  getAllContacts: async () => {
    set({ isUsersLoading: true });
    try {
      const res = await axiosInstance.get("/messages/contacts");
      set({ allContacts: res.data });
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not load contacts");
    } finally {
      set({ isUsersLoading: false });
    }
  },

  getMyChatPartners: async () => {
    set({ isUsersLoading: true });
    try {
      const res = await axiosInstance.get("/messages/chats");
      set({ chats: res.data });
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not load chats");
    } finally {
      set({ isUsersLoading: false });
    }
  },

  getMessagesByUserId: async (userId) => {
    const targetId = String(userId);
    set({ isMessagesLoading: true });
    try {
      const res = await axiosInstance.get(`/messages/${userId}`, {
        params: { page: 1, limit: MESSAGES_PAGE_SIZE },
      });
      // ignore stale responses if the user switched conversations mid-request
      if (String(get().selectedUser?._id) !== targetId) return;
      set({
        messages: res.data,
        messagePage: 1,
        hasMoreMessages: res.data.length === MESSAGES_PAGE_SIZE,
      });
    } catch (error) {
      if (String(get().selectedUser?._id) === targetId) {
        toast.error(error.response?.data?.message || "Something went wrong");
      }
    } finally {
      if (String(get().selectedUser?._id) === targetId) {
        set({ isMessagesLoading: false });
      }
    }
  },

  loadOlderMessages: async () => {
    const { selectedUser, messagePage, hasMoreMessages, isLoadingOlder, isLoadingMessages } = get();
    if (!selectedUser || !hasMoreMessages || isLoadingOlder || isLoadingMessages) return;

    const targetId = String(selectedUser._id);
    const nextPage = messagePage + 1;
    set({ isLoadingOlder: true });

    try {
      const res = await axiosInstance.get(`/messages/${selectedUser._id}`, {
        params: { page: nextPage, limit: MESSAGES_PAGE_SIZE },
      });
      if (String(get().selectedUser?._id) !== targetId) return;

      const current = get().messages;
      const existingIds = new Set(current.map((m) => String(m._id)));
      const older = res.data.filter((m) => !existingIds.has(String(m._id)));

      set({
        messages: [...older, ...current],
        messagePage: nextPage,
        hasMoreMessages: res.data.length === MESSAGES_PAGE_SIZE,
      });
    } catch (error) {
      if (String(get().selectedUser?._id) === targetId) {
        toast.error(error.response?.data?.message || "Could not load older messages");
      }
    } finally {
      if (String(get().selectedUser?._id) === targetId) {
        set({ isLoadingOlder: false });
      }
    }
  },

  sendMessage: async (messageData) => {
    const { selectedUser, messages } = get();
    const { authUser } = useAuthStore.getState();

    if (!selectedUser || !authUser) return false;

    const tempId = `temp-${Date.now()}`;

    const optimisticMessage = {
      _id: tempId,
      senderId: authUser._id,
      receiverId: selectedUser._id,
      text: messageData.text,
      image: messageData.image,
      createdAt: new Date().toISOString(),
      isOptimistic: true,
    };

    set({ messages: [...messages, optimisticMessage] });

    try {
      const res = await axiosInstance.post(`/messages/send/${selectedUser._id}`, messageData);
      // replace optimistic message with real one from server
      set({
        messages: get().messages.map((m) => (m._id === tempId ? res.data : m)),
      });
      return true;
    } catch (error) {
      // remove only the failed optimistic message (keep anything received meanwhile)
      set({ messages: get().messages.filter((m) => m._id !== tempId) });
      toast.error(error.response?.data?.message || "Something went wrong");
      return false;
    }
  },

  subscribeToMessages: () => {
    const { selectedUser } = get();
    if (!selectedUser) return;

    const socket = useAuthStore.getState().socket;
    if (!socket) return;

    // remove existing listener before adding to avoid stacking duplicates
    socket.off("newMessage");
    socket.on("newMessage", (newMessage) => {
      const currentSelectedUser = get().selectedUser;
      if (!currentSelectedUser) return;

      const isMessageSentFromSelectedUser =
        newMessage.senderId?.toString() === currentSelectedUser._id?.toString();
      if (!isMessageSentFromSelectedUser) return;

      const currentMessages = get().messages;
      set({ messages: [...currentMessages, newMessage] });

      if (get().isSoundEnabled) {
        const notificationSound = new Audio("/sounds/notification.mp3");
        notificationSound.currentTime = 0;
        notificationSound.play().catch((e) => console.log("Audio play failed:", e));
      }
    });
  },

  unsubscribeFromMessages: () => {
    const socket = useAuthStore.getState().socket;
    if (!socket) return;
    socket.off("newMessage");
  },

  // uses the free Groq (fast non-reasoning model + fallbacks) API via the backend for reply suggestions
  getReplySuggestions: async () => {
    const { messages, selectedUser } = get();
    const { authUser } = useAuthStore.getState();

    if (messages.length === 0) {
      toast.error("No messages to analyse yet");
      return;
    }

    set({ isLoadingSuggestions: true, replySuggestions: [] });

    try {
      // build a readable transcript of the last 20 messages for the AI to analyse
      const transcript = messages
        .slice(-20)
        .map((msg) => {
          const senderName =
            msg.senderId?.toString() === authUser._id?.toString() ? "Me" : selectedUser.fullName;
          return `${senderName}: ${msg.text || "[image]"}`;
        })
        .join("\n");

      const res = await axiosInstance.post("/messages/reply-suggestions", { transcript });
      const suggestions = Array.isArray(res.data?.suggestions)
        ? res.data.suggestions.filter((s) => typeof s === "string" && s.trim())
        : [];

      if (suggestions.length === 0) {
        toast.error("AI returned no suggestions. Please try again.");
        return;
      }

      set({ replySuggestions: suggestions });
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not get suggestions");
    } finally {
      set({ isLoadingSuggestions: false });
    }
  },

  clearReplySuggestions: () => set({ replySuggestions: [] }),
}));

export default useChatStore;
