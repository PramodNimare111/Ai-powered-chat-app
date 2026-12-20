import { ENV } from "./env.js";
import { resendClient } from "./resend.js";

const BREVO_API_URL = "https://api.brevo.com/v3/smtp/email";

const looksLikeResendTestSender = (email) => /@resend\.dev$/i.test(email || "");
const normalizeAddress = (email) => String(email || "").trim().toLowerCase();

// Provider order: Brevo (free, no domain needed) -> Resend (needs verified domain)
// -> Resend test sender, which can only deliver to the Resend account owner's address
// -> console fallback in development so the OTP flow can still be tested without any email.
export const getMailProvider = (to = "") => {
  if (ENV.BREVO_API_KEY && ENV.EMAIL_FROM) return "brevo";

  if (ENV.RESEND_API_KEY && ENV.EMAIL_FROM) {
    if (!looksLikeResendTestSender(ENV.EMAIL_FROM)) return "resend";

    const testRecipient = normalizeAddress(ENV.RESEND_TEST_RECIPIENT);
    if (testRecipient && normalizeAddress(to) === testRecipient) return "resend";
  }

  if (ENV.NODE_ENV !== "production") return "console";
  return null;
};

const stripHtml = (html = "") =>
  String(html)
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const sendViaBrevo = async ({ to, subject, html, text }) => {
  if (looksLikeResendTestSender(ENV.EMAIL_FROM)) {
    throw new Error(
      "EMAIL_FROM must be a verified Brevo sender address (not a resend.dev test address)"
    );
  }

  const response = await fetch(BREVO_API_URL, {
    method: "POST",
    signal: AbortSignal.timeout(15000),
    headers: {
      "api-key": ENV.BREVO_API_KEY,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      sender: { name: ENV.EMAIL_FROM_NAME || "CueChat", email: ENV.EMAIL_FROM },
      to: [{ email: to }],
      subject,
      htmlContent: html,
      textContent: text || stripHtml(html),
    }),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`Brevo email failed (${response.status}): ${body.slice(0, 300)}`);
  }

  const data = await response.json().catch(() => ({}));
  return { provider: "brevo", id: data?.messageId };
};

const sendViaResend = async ({ to, subject, html, text }) => {
  if (!resendClient) {
    const error = new Error("Resend is not configured. Set RESEND_API_KEY.");
    error.code = "MAIL_NOT_CONFIGURED";
    throw error;
  }

  const { data, error } = await resendClient.emails.send({
    from: `${ENV.EMAIL_FROM_NAME || "CueChat"} <${ENV.EMAIL_FROM}>`,
    to,
    subject,
    html,
    ...(text ? { text } : {}),
  });

  if (error) {
    throw new Error(`Resend email failed: ${error.message || JSON.stringify(error)}`);
  }

  return { provider: "resend", id: data?.id };
};

export const sendMail = async ({ to, subject, html, text }) => {
  const provider = getMailProvider(to);

  if (!provider) {
    const error = new Error(
      "Email service is not configured. Set BREVO_API_KEY or verify a sending domain in Resend."
    );
    error.code = "MAIL_NOT_CONFIGURED";
    throw error;
  }

  if (provider === "brevo") return sendViaBrevo({ to, subject, html, text });
  if (provider === "resend") return sendViaResend({ to, subject, html, text });

  // development fallback: print to the backend console
  console.log(`\n[DEV EMAIL] To: ${to}\nSubject: ${subject}\n${text || stripHtml(html)}\n`);
  return { provider: "console" };
};
