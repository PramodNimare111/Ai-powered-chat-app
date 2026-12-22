import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

// load backend/.env relative to this file so the server works regardless of the cwd
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../.env"), quiet: true });

const isProduction = process.env.NODE_ENV === "production";

export const ENV = {
  PORT: process.env.PORT,
  MONGO_URI: process.env.MONGO_URI,
  JWT_SECRET: process.env.JWT_SECRET,
  NODE_ENV: process.env.NODE_ENV,
  // Render provides RENDER_EXTERNAL_URL automatically; CLIENT_URL still wins
  // when a custom domain is configured.
  CLIENT_URL: process.env.CLIENT_URL || process.env.RENDER_EXTERNAL_URL,
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  // with Resend's onboarding@resend.dev test sender, only this account-owner address can receive mail
  RESEND_TEST_RECIPIENT: process.env.RESEND_TEST_RECIPIENT,
  BREVO_API_KEY: process.env.BREVO_API_KEY,
  EMAIL_FROM: process.env.EMAIL_FROM,
  EMAIL_FROM_NAME: process.env.EMAIL_FROM_NAME,
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
  ARCJET_KEY: process.env.ARCJET_KEY,
  ARCJET_ENV: process.env.ARCJET_ENV,
  GROQ_API_KEY: process.env.GROQ_API_KEY,
  GROQ_MODEL: process.env.GROQ_MODEL,
  OTP_SECRET: process.env.OTP_SECRET,
};

// Fail fast on missing core production settings instead of discovering them
// after the first request. Optional integrations only warn so the app can
// still start while they are being configured.
export const validateEnv = () => {
  if (!isProduction) return;

  const required = ["MONGO_URI", "JWT_SECRET", "CLIENT_URL", "ARCJET_KEY"];
  const missing = required.filter((key) => !ENV[key]);
  if (missing.length) {
    throw new Error(
      `Missing required production environment variables: ${missing.join(", ")}`
    );
  }

  let clientUrl;
  try {
    clientUrl = new URL(ENV.CLIENT_URL);
  } catch {
    throw new Error("CLIENT_URL must be an absolute URL, e.g. https://cuechat.example.com");
  }

  if (!["http:", "https:"].includes(clientUrl.protocol)) {
    throw new Error("CLIENT_URL must use http:// or https://");
  }
  if (clientUrl.protocol !== "https:") {
    console.warn("[env] CLIENT_URL is not HTTPS; secure auth cookies may not work.");
  }
  if (ENV.JWT_SECRET.length < 32) {
    console.warn("[env] JWT_SECRET should be at least 32 characters in production.");
  }

  if (!ENV.BREVO_API_KEY && !ENV.RESEND_API_KEY) {
    console.warn("[env] No email provider configured; signup OTP emails will fail.");
  }
  if (!ENV.EMAIL_FROM) {
    console.warn("[env] EMAIL_FROM is missing; signup OTP emails will fail.");
  }
  if (
    !ENV.CLOUDINARY_CLOUD_NAME ||
    !ENV.CLOUDINARY_API_KEY ||
    !ENV.CLOUDINARY_API_SECRET
  ) {
    console.warn("[env] Cloudinary is not fully configured; image uploads will fail.");
  }
  if (!ENV.GROQ_API_KEY) {
    console.warn("[env] GROQ_API_KEY is missing; AI reply suggestions will fail.");
  }
};

// normalize a configured client URL (e.g. strips trailing slash/path) to its origin
export const getClientOrigin = (url) => {
  if (!url) return url;
  try {
    return new URL(url).origin;
  } catch {
    return url;
  }
};
