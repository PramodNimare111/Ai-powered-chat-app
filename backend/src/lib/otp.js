import crypto from "crypto";
import { ENV } from "./env.js";

export const OTP_TTL_MINUTES = 10;
export const OTP_TTL_MS = OTP_TTL_MINUTES * 60 * 1000;
export const OTP_RESEND_COOLDOWN_SECONDS = 60;
export const OTP_RESEND_COOLDOWN_MS = OTP_RESEND_COOLDOWN_SECONDS * 1000;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_MAX_REQUESTS_PER_WINDOW = 5;
export const OTP_REQUEST_WINDOW_MS = 60 * 60 * 1000; // 1 hour

const getSecret = () => {
  const secret = ENV.OTP_SECRET || ENV.JWT_SECRET;
  if (!secret) {
    throw new Error("OTP_SECRET or JWT_SECRET must be configured");
  }
  return secret;
};

// 6-digit numeric code (cryptographically random)
export const generateOtp = () => String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");

// keyed hash so the code is never stored in plaintext
export const hashOtp = (email, code) =>
  crypto
    .createHmac("sha256", getSecret())
    .update(`${String(email).toLowerCase()}:${code}`)
    .digest("hex");

export const verifyOtpHash = (email, code, expectedHash) => {
  if (typeof expectedHash !== "string" || !/^[a-f0-9]{64}$/i.test(expectedHash)) {
    return false;
  }

  const actual = Buffer.from(hashOtp(email, code), "hex");
  const expected = Buffer.from(expectedHash, "hex");
  if (actual.length !== expected.length) return false;

  return crypto.timingSafeEqual(actual, expected);
};
