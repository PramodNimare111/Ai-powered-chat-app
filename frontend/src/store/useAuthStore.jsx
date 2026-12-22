import { create } from "zustand";
import { axiosInstance } from "../lib/axios";
import toast from "react-hot-toast";
import { io } from "socket.io-client";

const BASE_URL = import.meta.env.MODE === "development"
  ? "http://localhost:3000"
  : import.meta.env.VITE_API_URL || window.location.origin;

const useAuthStore = create((set, get) => ({
  authUser: null,
  isCheckingAuth: true,
  isSendingOtp: false,
  isVerifyingOtp: false,
  isLoggingIn: false,
  socket: null,
  onlineUsers: [],

  checkAuth: async () => {
    try {
      const res = await axiosInstance.get("/auth/check");
      set({ authUser: res.data });
      get().connectSocket();
    } catch (error) {
      console.log("Error in authCheck:", error);
      set({ authUser: null });
    } finally {
      set({ isCheckingAuth: false });
    }
  },

  // signup step 1: request a 6-digit verification code by email
  sendSignupOtp: async (data) => {
    set({ isSendingOtp: true });
    try {
      const res = await axiosInstance.post("/auth/signup/send-otp", data);
      return { success: true, data: res.data };
    } catch (error) {
      const message = error.response?.data?.message || "Could not send verification code";
      toast.error(message);
      return {
        success: false,
        message,
        retryAfter: error.response?.data?.retryAfter,
      };
    } finally {
      set({ isSendingOtp: false });
    }
  },

  // signup step 2: verify the code and create the account
  verifySignupOtp: async (data) => {
    set({ isVerifyingOtp: true });
    try {
      const res = await axiosInstance.post("/auth/signup/verify-otp", data);
      set({ authUser: res.data });
      toast.success("Account created successfully!");
      get().connectSocket();
      return { success: true, data: res.data };
    } catch (error) {
      const message = error.response?.data?.message || "Could not verify code";
      toast.error(message);
      return { success: false, message };
    } finally {
      set({ isVerifyingOtp: false });
    }
  },

  login: async (data) => {
    set({ isLoggingIn: true });
    try {
      const res = await axiosInstance.post("/auth/login", data);
      set({ authUser: res.data });

      toast.success("Logged in successfully");

      get().connectSocket();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not log in");
    } finally {
      set({ isLoggingIn: false });
    }
  },

  logout: async () => {
    try {
      await axiosInstance.post("/auth/logout");
      set({ authUser: null, onlineUsers: [] });
      toast.success("Logged out successfully");
      get().disconnectSocket();
      return true;
    } catch (error) {
      toast.error("Error logging out");
      console.log("Logout error:", error);
      return false;
    }
  },

  updateProfile: async (data) => {
    try {
      const res = await axiosInstance.put("/auth/update-profile", data);
      set({ authUser: res.data });
      toast.success("Profile updated successfully");
    } catch (error) {
      console.log("Error in update profile:", error);
      toast.error(error.response?.data?.message || "Could not update profile");
    }
  },

  updateAutoReply: async (data) => {
    try {
      const res = await axiosInstance.put("/auth/update-auto-reply", data);
      set({ authUser: res.data });
      toast.success(
        data.isEnabled !== undefined
          ? data.isEnabled
            ? "Auto-reply enabled"
            : "Auto-reply disabled"
          : "Auto-reply message saved"
      );
    } catch (error) {
      console.log("Error in updateAutoReply:", error);
      toast.error(error.response?.data?.message || "Something went wrong");
    }
  },

  connectSocket: () => {
    const { authUser } = get();
    if (!authUser || get().socket?.connected) return;

    const socket = io(BASE_URL, {
      withCredentials: true, // this ensures cookies are sent with the connection
    });

    socket.connect();

    set({ socket });

    // listen for online users event
    socket.on("getOnlineUsers", (userIds) => {
      set({ onlineUsers: userIds });
    });
  },

  disconnectSocket: () => {
    if (get().socket?.connected) get().socket.disconnect();
  },
}));

export default useAuthStore;
