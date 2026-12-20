import express from "express";
import cookieParser from "cookie-parser";
import path from "path";
import { fileURLToPath } from "url";
import cors from "cors";

import authRoutes from "./routes/auth.routes.js";
import messageRoutes from "./routes/message.routes.js";
import { connectDB } from "./lib/db.js";
import { ENV, getClientOrigin } from "./lib/env.js";
import { app, server } from "./lib/socket.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "../..");

const PORT = ENV.PORT || 3000;

const allowedOrigin = ENV.NODE_ENV === "production" ? getClientOrigin(ENV.CLIENT_URL) : "http://localhost:5173";

app.use(
  cors({
    origin: allowedOrigin,
    credentials: true,
  })
);

app.use(express.json({ limit: "5mb" })); // req.body

app.use(cookieParser());

// lightweight health check for hosting platforms (intentionally skips Arcjet/auth)
app.get("/api/health", (_, res) => {
  res.status(200).json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/messages", messageRoutes);

// unknown API routes should return JSON 404, not the SPA HTML
app.use("/api", (_, res) => {
  res.status(404).json({ message: "API route not found" });
});

// make ready for deployment
if (ENV.NODE_ENV === "production") {
  app.use(express.static(path.join(projectRoot, "frontend", "dist")));

  app.get("/{*splat}", (_, res) => {
    res.sendFile(path.join(projectRoot, "frontend", "dist", "index.html"));
  });
}

server.listen(PORT, () => {
  console.log("Server running on port: " + PORT);
  connectDB();
});