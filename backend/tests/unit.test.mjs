import test from "node:test";
import assert from "node:assert/strict";

import {
  OTP_MAX_ATTEMPTS,
  OTP_MAX_REQUESTS_PER_WINDOW,
  OTP_RESEND_COOLDOWN_SECONDS,
  OTP_TTL_MINUTES,
  OTP_TTL_MS,
  generateOtp,
  hashOtp,
  verifyOtpHash,
} from "../src/lib/otp.js";
import {
  createOtpEmailTemplate,
  createWelcomeEmailTemplate,
} from "../src/emails/emailTemplates.js";
import { getMailProvider, sendMail } from "../src/lib/mailer.js";
import { ENV } from "../src/lib/env.js";

const ENV_KEYS = [
  "BREVO_API_KEY",
  "RESEND_API_KEY",
  "EMAIL_FROM",
  "EMAIL_FROM_NAME",
  "RESEND_TEST_RECIPIENT",
  "NODE_ENV",
];
const snapshot = () => Object.fromEntries(ENV_KEYS.map((key) => [key, ENV[key]]));
const restore = (values) => Object.assign(ENV, values);

test("OTP generation produces 6-digit numeric codes", () => {
  const seen = new Set();
  for (let i = 0; i < 1000; i += 1) {
    const code = generateOtp();
    assert.match(code, /^\d{6}$/);
    seen.add(code);
  }
  assert.ok(seen.size > 900, `expected high uniqueness, got ${seen.size}/1000`);
});

test("OTP policy constants match the documented security rules", () => {
  assert.equal(OTP_TTL_MINUTES, 10);
  assert.equal(OTP_TTL_MS, 10 * 60 * 1000);
  assert.equal(OTP_RESEND_COOLDOWN_SECONDS, 60);
  assert.equal(OTP_MAX_ATTEMPTS, 5);
  assert.equal(OTP_MAX_REQUESTS_PER_WINDOW, 5);
});

test("OTP hashing is deterministic, keyed, normalized and verifies safely", () => {
  const code = "123456";
  const hash = hashOtp("User@Example.com", code);

  assert.match(hash, /^[a-f0-9]{64}$/);
  assert.equal(hashOtp("user@example.com", code), hash, "email should be case-insensitive");
  assert.notEqual(hashOtp("user@example.com", "654321"), hash, "code must affect the hash");
  assert.notEqual(hashOtp("other@example.com", code), hash, "email must affect the hash");
  assert.ok(!hash.includes(code), "plaintext code must not appear in the hash");

  assert.equal(verifyOtpHash("user@example.com", code, hash), true);
  assert.equal(verifyOtpHash("USER@EXAMPLE.COM", code, hash), true);
  assert.equal(verifyOtpHash("user@example.com", "000000", hash), false);
  assert.equal(verifyOtpHash("user@example.com", code, "not-a-hash"), false);
  assert.equal(verifyOtpHash("user@example.com", code, null), false);
  assert.equal(verifyOtpHash("user@example.com", code, hash.toUpperCase()), true);
});

test("OTP email template escapes user input and carries the CueChat brand", () => {
  const html = createOtpEmailTemplate('<script>alert("x")</script>', "482913", 10);

  assert.ok(html.includes("482913"));
  assert.ok(html.includes("10 minutes"));
  assert.ok(html.includes("CueChat"));
  assert.ok(!html.includes("<script>"), "script tag must be escaped");
  assert.ok(html.includes("&lt;script&gt;"));
  assert.ok(!html.includes("Messenger"));
});

test("welcome email template carries the CueChat brand and tagline", () => {
  const html = createWelcomeEmailTemplate("Pramod", "http://localhost:5173");

  assert.ok(html.includes("CueChat"));
  assert.ok(html.includes("Cue the conversation."));
  assert.ok(html.includes("Pramod"));
  assert.ok(html.includes("http://localhost:5173"));
  assert.ok(!html.includes("Messenger"));
});

test("mail provider selection prefers Brevo, then Resend, then dev console", () => {
  const saved = snapshot();
  try {
    // Brevo takes priority when configured
    Object.assign(ENV, {
      BREVO_API_KEY: "xkeysib-test",
      RESEND_API_KEY: "re_test",
      EMAIL_FROM: "sender@example.com",
      NODE_ENV: "production",
    });
    assert.equal(getMailProvider("anyone@example.com"), "brevo");

    // Resend with a real domain works when Brevo is missing
    Object.assign(ENV, { BREVO_API_KEY: "", EMAIL_FROM: "hello@my-domain.dev" });
    assert.equal(getMailProvider("anyone@example.com"), "resend");

    // Resend test sender only delivers to the configured owner address
    Object.assign(ENV, {
      EMAIL_FROM: "onboarding@resend.dev",
      RESEND_TEST_RECIPIENT: "Owner@Example.com",
    });
    assert.equal(getMailProvider("owner@example.com"), "resend");
    assert.equal(getMailProvider("someone-else@example.com"), null);

    // ...and falls back to the dev console outside production
    ENV.NODE_ENV = "development";
    assert.equal(getMailProvider("someone-else@example.com"), "console");

    // No provider in production -> null (surfaced as MAIL_NOT_CONFIGURED)
    ENV.NODE_ENV = "production";
    assert.equal(getMailProvider("someone-else@example.com"), null);
  } finally {
    restore(saved);
  }
});

test("sendMail calls Brevo v3 API with the configured sender and returns message id", async () => {
  const saved = snapshot();
  const originalFetch = globalThis.fetch;
  let captured;
  try {
    Object.assign(ENV, {
      BREVO_API_KEY: "xkeysib-test",
      EMAIL_FROM: "sender@example.com",
      EMAIL_FROM_NAME: "CueChat",
      NODE_ENV: "production",
    });

    globalThis.fetch = async (url, init) => {
      captured = { url, init, body: JSON.parse(init.body) };
      return new Response(JSON.stringify({ messageId: "<msg-123@smtp>" }), {
        status: 201,
        headers: { "Content-Type": "application/json" },
      });
    };

    const result = await sendMail({
      to: "recipient@example.com",
      subject: "Your code",
      html: "<p>Hello</p>",
      text: "Hello",
    });

    assert.deepEqual(result, { provider: "brevo", id: "<msg-123@smtp>" });
    assert.equal(captured.url, "https://api.brevo.com/v3/smtp/email");
    assert.equal(captured.init.method, "POST");
    assert.equal(captured.init.headers["api-key"], "xkeysib-test");
    assert.equal(captured.init.headers["Content-Type"], "application/json");
    assert.deepEqual(captured.body.sender, { name: "CueChat", email: "sender@example.com" });
    assert.deepEqual(captured.body.to, [{ email: "recipient@example.com" }]);
    assert.equal(captured.body.subject, "Your code");
    assert.equal(captured.body.htmlContent, "<p>Hello</p>");
    assert.equal(captured.body.textContent, "Hello");
  } finally {
    globalThis.fetch = originalFetch;
    restore(saved);
  }
});

test("sendMail rejects resend.dev sender on Brevo and surfaces API errors", async () => {
  const saved = snapshot();
  const originalFetch = globalThis.fetch;
  try {
    Object.assign(ENV, {
      BREVO_API_KEY: "xkeysib-test",
      EMAIL_FROM: "onboarding@resend.dev",
      NODE_ENV: "production",
    });

    let called = false;
    globalThis.fetch = async () => {
      called = true;
      return new Response("{}", { status: 201 });
    };
    await assert.rejects(
      sendMail({ to: "a@example.com", subject: "s", html: "<p>x</p>" }),
      /verified Brevo sender/
    );
    assert.equal(called, false, "unverified resend.dev sender must not hit Brevo API");

    // Brevo API failure path
    ENV.EMAIL_FROM = "sender@example.com";
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ message: "Unauthorized" }), { status: 401 });
    await assert.rejects(
      sendMail({ to: "a@example.com", subject: "s", html: "<p>x</p>" }),
      /Brevo email failed \(401\)/
    );
  } finally {
    globalThis.fetch = originalFetch;
    restore(saved);
  }
});

test("sendMail falls back to console in development and throws in production when unconfigured", async () => {
  const saved = snapshot();
  const originalLog = console.log;
  try {
    Object.assign(ENV, {
      BREVO_API_KEY: "",
      RESEND_API_KEY: "",
      EMAIL_FROM: "sender@example.com",
      NODE_ENV: "development",
    });

    const logs = [];
    console.log = (...args) => logs.push(args.join(" "));
    const result = await sendMail({
      to: "dev@example.com",
      subject: "Dev subject",
      html: "<p>Hello dev</p>",
      text: "Hello dev",
    });
    console.log = originalLog;

    assert.deepEqual(result, { provider: "console" });
    assert.ok(logs.some((line) => line.includes("[DEV EMAIL]") && line.includes("dev@example.com")));

    ENV.NODE_ENV = "production";
    await assert.rejects(
      sendMail({ to: "prod@example.com", subject: "s", html: "<p>x</p>" }),
      (error) => error.code === "MAIL_NOT_CONFIGURED"
    );
  } finally {
    console.log = originalLog;
    restore(saved);
  }
});
