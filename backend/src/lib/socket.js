import { Server } from "socket.io";
import http from "http";
import express from "express";
import { ENV, getClientOrigin } from "./env.js";
import { socketAuthMiddleware } from "../middleware/socket.auth.middleware.js";

const app = express();
const server = http.createServer(app);

const allowedOrigin = ENV.NODE_ENV === "production" ? getClientOrigin(ENV.CLIENT_URL) : "http://localhost:5173";

const io = new Server(server, {
  cors: {
    origin: allowedOrigin,
    methods: ["GET", "POST"],
    credentials: true,
  },
});

// apply authentication middleware to all socket connections
io.use(socketAuthMiddleware);

// userId -> Set of socket ids (supports multiple tabs/devices per user)
const userSocketMap = new Map();

export function getReceiverSocketIds(userId) {
  return Array.from(userSocketMap.get(String(userId)) || []);
}

// kept for backwards compatibility: returns the first active socket id
export function getReceiverSocketId(userId) {
  return getReceiverSocketIds(userId)[0];
}

export function isUserOnline(userId) {
  return userSocketMap.has(String(userId));
}

export function emitToUser(userId, event, payload) {
  for (const socketId of getReceiverSocketIds(userId)) {
    io.to(socketId).emit(event, payload);
  }
}

function emitOnlineUsers() {
  io.emit("getOnlineUsers", Array.from(userSocketMap.keys()));
}

io.on("connection", (socket) => {
  console.log("A user connected", socket.user.fullName);

  const userId = socket.userId;

  if (!userSocketMap.has(userId)) {
    userSocketMap.set(userId, new Set());
  }
  userSocketMap.get(userId).add(socket.id);

  // io.emit() is used to send events to all connected clients
  emitOnlineUsers();

  // with socket.on we listen for events from clients
  socket.on("disconnect", () => {
    console.log("A user disconnected", socket.user.fullName);

    const sockets = userSocketMap.get(userId);
    if (sockets) {
      sockets.delete(socket.id);
      if (sockets.size === 0) {
        userSocketMap.delete(userId);
      }
    }

    emitOnlineUsers();
  });
});

export { io, app, server };
