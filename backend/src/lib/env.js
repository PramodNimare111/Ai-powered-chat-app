import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

// load backend/.env relative to this file so the server works regardless of the cwd
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../.env"), quiet: true });

export const ENV = {
  PORT: process.env.PORT,
  MONGO_URI: process.env.MONGO_URI,
  JWT_SECRET: process.env.JWT_SECRET,
  NODE_ENV: process.env.NODE_ENV,
  CLIENT_URL: process.env.CLIENT_URL,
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

// normalize a configured client URL (e.g. strips trailing slash/path) to its origin
export const getClientOrigin = (url) => {
  if (!url) return url;
  try {
    return new URL(url).origin;
  } catch {
    return url;
  }
};
