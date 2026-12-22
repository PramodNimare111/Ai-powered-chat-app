import express from "express";
import cookieParser from "cookie-parser";
import path from "path";
import { fileURLToPath } from "url";
import cors from "cors";
import mongoose from "mongoose";

import authRoutes from "./routes/auth.routes.js";
import messageRoutes from "./routes/message.routes.js";
import { connectDB } from "./lib/db.js";
import { ENV, getClientOrigin, validateEnv } from "./lib/env.js";
import { app, io, server } from "./lib/socket.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "../..");
const frontendDist = path.join(projectRoot, "frontend", "dist");
const assetsDir = path.join(frontendDist, "assets") + path.sep;

const PORT = ENV.PORT || 3000;
const isProduction = ENV.NODE_ENV === "production";

validateEnv();

if (isProduction) {
  // Render/Heroku/Vercel-style reverse proxies terminate TLS in front of Express.
  app.set("trust proxy", 1);
}
app.disable("x-powered-by");

app.use((_, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  if (isProduction) {
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  next();
});

const allowedOrigin = isProduction ? getClientOrigin(ENV.CLIENT_URL) : "http://localhost:5173";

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

// In production the Express server also serves the built React app, so the
// frontend, REST API and Socket.IO all share one origin (required for cookies).
if (isProduction) {
  app.use(
    express.static(frontendDist, {
      index: false,
      setHeaders: (res, filePath) => {
        if (filePath.startsWith(assetsDir)) {
          // Vite asset filenames include a content hash.
          res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        } else {
          res.setHeader("Cache-Control", "public, max-age=3600");
        }
      },
    })
  );

  app.get("/{*splat}", (req, res) => {
    // Missing static files (e.g. an old hashed JS chunk) should be a real 404,
    // not the SPA HTML with a 200 status.
    if (path.extname(req.path)) {
      return res.status(404).type("txt").send("Not found");
    }

    res.sendFile(path.join(frontendDist, "index.html"), {
      headers: { "Cache-Control": "no-cache, no-store, must-revalidate" },
    });
  });
}

const startServer = async () => {
  await connectDB();
  server.listen(PORT, () => {
    console.log(`Server running on port: ${PORT}`);
  });
};

startServer().catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});

// Let the hosting platform stop the process cleanly during deploys/restarts.
let shuttingDown = false;
const shutdown = async (signal) => {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`${signal} received, shutting down...`);

  const forceExit = setTimeout(() => {
    console.error("Forced shutdown after timeout");
    process.exit(1);
  }, 10000);
  forceExit.unref();

  try {
    await new Promise((resolve) => io.close(resolve));
    await mongoose.disconnect();
    clearTimeout(forceExit);
    process.exit(0);
  } catch (error) {
    console.error("Error during shutdown:", error);
    process.exit(1);
  }
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
