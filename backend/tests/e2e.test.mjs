import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

import mongoose from "mongoose";
import { ENV } from "../src/lib/env.js";
import { hashOtp } from "../src/lib/otp.js";
import User from "../src/models/User.js";
import Message from "../src/models/Message.js";
import Otp from "../src/models/Otp.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(__dirname, "..");
const projectRoot = path.resolve(backendRoot, "..");

const requireFrontend = createRequire(path.join(projectRoot, "frontend", "package.json"));
const { io } = requireFrontend("socket.io-client");

const PORT = 3199;
const BASE = `http://localhost:${PORT}`;
const CLIENT = "http://localhost:5173";
const stamp = Date.now();
const emailA = `cuechat.e2e.${stamp}.a@example.com`;
const emailB = `cuechat.e2e.${stamp}.b@example.com`;
const emailC = `cuechat.e2e.${stamp}.c@example.com`;
const emailPrefix = `^cuechat\\.e2e\\.${stamp}\\.`;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

test("CueChat API + socket end-to-end", { timeout: 120000 }, async () => {
  const child = spawn(process.execPath, ["src/server.js"], {
    cwd: backendRoot,
    env: {
      ...process.env,
      PORT: String(PORT),
      NODE_ENV: "development",
      CLIENT_URL: CLIENT,
      // force the console mailer so OTP tests never send real emails
      BREVO_API_KEY: "",
      RESEND_API_KEY: "",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });

  let logBuffer = "";
  let errBuffer = "";
  child.stdout.on("data", (chunk) => {
    logBuffer += chunk.toString();
  });
  child.stderr.on("data", (chunk) => {
    errBuffer += chunk.toString();
  });

  const sockets = [];
  const passed = [];

  const pass = (name) => {
    passed.push(name);
    console.log(`  PASS  ${name}`);
  };

  const check = (name, condition, detail = "") => {
    if (!condition) {
      throw new Error(`${name}${detail ? ` — ${detail}` : ""}`);
    }
    pass(name);
  };

  const equal = (name, actual, expected) => {
    assert.deepStrictEqual(actual, expected);
    pass(name);
  };

  const api = async (route, { method = "GET", body, cookie, headers = {} } = {}) => {
    const res = await fetch(`${BASE}${route}`, {
      method,
      headers: {
        Origin: CLIENT,
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(cookie ? { Cookie: cookie } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
    const setCookies =
      typeof res.headers.getSetCookie === "function" ? res.headers.getSetCookie() : [];
    return { status: res.status, data, setCookies, headers: res.headers };
  };

  const cookieFrom = (setCookies) => {
    const raw = setCookies.find((value) => value.startsWith("jwt="));
    return raw ? raw.split(";")[0] : "";
  };

  const waitForHealth = async () => {
    const deadline = Date.now() + 20000;
    while (Date.now() < deadline) {
      if (child.exitCode !== null) {
        throw new Error(`server exited early (${child.exitCode}): ${errBuffer || logBuffer}`);
      }
      try {
        const res = await fetch(`${BASE}/api/health`);
        if (res.status === 200) return;
      } catch {
        // not listening yet
      }
      await sleep(150);
    }
    throw new Error(`server did not become healthy:\n${logBuffer}\n${errBuffer}`);
  };

  const waitForOtp = async (email, fromIndex, timeout = 6000) => {
    const deadline = Date.now() + timeout;
    while (Date.now() < deadline) {
      const slice = logBuffer.slice(fromIndex);
      const marker = `[DEV EMAIL] To: ${email}`;
      const markerIndex = slice.lastIndexOf(marker);
      if (markerIndex !== -1) {
        const block = slice.slice(markerIndex);
        const match = block.match(/Your CueChat verification code is (\d{6})/);
        if (match) return match[1];
      }
      await sleep(50);
    }
    throw new Error(`Timed out waiting for dev OTP email to ${email}\n${logBuffer.slice(fromIndex)}`);
  };

  // Removes any leftover OTP record so cooldown/limits never interfere with the next case.
  const requestOtp = async (payload) => {
    const normalizedEmail = payload.email.trim().toLowerCase();
    await Otp.deleteMany({ email: normalizedEmail });
    const mark = logBuffer.length;
    const res = await api("/api/auth/signup/send-otp", { method: "POST", body: payload });
    const code = res.status === 200 ? await waitForOtp(normalizedEmail, mark) : null;
    return { res, code, email: normalizedEmail };
  };

  const signup = async (email, fullName, password) => {
    const { res: sendRes, code } = await requestOtp({ fullName, email, password });
    assert.equal(sendRes.status, 200, JSON.stringify(sendRes.data));
    const verifyRes = await api("/api/auth/signup/verify-otp", {
      method: "POST",
      body: { fullName, email, password, otp: code },
    });
    return { sendRes, verifyRes, code, cookie: cookieFrom(verifyRes.setCookies) };
  };

  const openSocket = (cookie) =>
    new Promise((resolve, reject) => {
      const socket = io(BASE, {
        transports: ["websocket"],
        reconnection: false,
        timeout: 5000,
        extraHeaders: cookie ? { Cookie: cookie } : {},
      });
      const state = { online: null, messages: [], connected: false };
      const timer = setTimeout(() => {
        socket.close();
        reject(new Error("socket connect timeout"));
      }, 7000);
      socket.on("getOnlineUsers", (ids) => {
        state.online = ids;
      });
      socket.on("newMessage", (message) => {
        state.messages.push(message);
      });
      socket.on("connect", () => {
        clearTimeout(timer);
        state.connected = true;
        sockets.push(socket);
        resolve({ socket, state });
      });
      socket.on("connect_error", (error) => {
        clearTimeout(timer);
        socket.close();
        reject(error);
      });
    });

  const expectSocketRejected = (cookie) =>
    new Promise((resolve, reject) => {
      const socket = io(BASE, {
        transports: ["websocket"],
        reconnection: false,
        timeout: 5000,
        extraHeaders: cookie ? { Cookie: cookie } : {},
      });
      const timer = setTimeout(() => {
        socket.close();
        reject(new Error("expected socket rejection but it timed out"));
      }, 7000);
      socket.on("connect", () => {
        clearTimeout(timer);
        socket.close();
        reject(new Error("socket connected without a valid session"));
      });
      socket.on("connect_error", (error) => {
        clearTimeout(timer);
        socket.close();
        resolve(error);
      });
    });

  const waitFor = async (predicate, timeout = 5000, label = "condition") => {
    const deadline = Date.now() + timeout;
    while (Date.now() < deadline) {
      if (await predicate()) return true;
      await sleep(50);
    }
    throw new Error(`Timed out waiting for ${label}`);
  };

  try {
    await mongoose.connect(ENV.MONGO_URI);
    await waitForHealth();
    pass("isolated test server starts on port 3199 and reports healthy");

    // ------------------------------------------------------------------
    // Routing, health and authentication gates
    // ------------------------------------------------------------------
    const health = await api("/api/health");
    equal("GET /api/health -> 200 ok", [health.status, health.data], [200, { status: "ok" }]);
    check(
      "CORS allows the dev client origin",
      health.headers.get("access-control-allow-origin") === CLIENT,
      String(health.headers.get("access-control-allow-origin"))
    );
    const evilHealth = await api("/api/health", { headers: { Origin: "http://evil.example" } });
    check(
      "CORS does not allow an unknown origin",
      evilHealth.headers.get("access-control-allow-origin") !== "http://evil.example",
      String(evilHealth.headers.get("access-control-allow-origin"))
    );

    const api404 = await api("/api/does-not-exist");
    equal("unknown /api route -> JSON 404", [api404.status, api404.data.message], [404, "API route not found"]);

    const oldSignup = await api("/api/auth/signup", {
      method: "POST",
      body: { fullName: "Old Flow", email: emailA, password: "Password123!" },
    });
    equal("removed direct signup route -> 404", oldSignup.status, 404);

    const unauthCheck = await api("/api/auth/check");
    equal("GET /api/auth/check without cookie -> 401", unauthCheck.status, 401);
    const badTokenCheck = await api("/api/auth/check", { cookie: "jwt=not.a.valid.token" });
    equal("GET /api/auth/check with invalid token -> 401", badTokenCheck.status, 401);

    const unauthContacts = await api("/api/messages/contacts");
    equal("GET /api/messages/contacts unauthenticated -> 401", unauthContacts.status, 401);

    // ------------------------------------------------------------------
    // Input validation
    // ------------------------------------------------------------------
    const invalidCases = [
      ["send-otp empty body", "/api/auth/signup/send-otp", {}, 400, "All fields are required"],
      [
        "send-otp invalid email",
        "/api/auth/signup/send-otp",
        { fullName: "A", email: "not-an-email", password: "Password123!" },
        400,
        "Invalid email",
      ],
      [
        "send-otp short password",
        "/api/auth/signup/send-otp",
        { fullName: "A", email: "valid@example.com", password: "123" },
        400,
        "Password must be at least 6 characters",
      ],
      [
        "send-otp long full name",
        "/api/auth/signup/send-otp",
        { fullName: "x".repeat(81), email: "valid@example.com", password: "Password123!" },
        400,
        "Full name must be 80 characters or less",
      ],
      [
        "send-otp non-string fields",
        "/api/auth/signup/send-otp",
        { fullName: 12, email: true, password: null },
        400,
        "All fields are required",
      ],
      ["verify-otp missing fields", "/api/auth/signup/verify-otp", {}, 400, "All fields are required"],
      [
        "verify-otp malformed code",
        "/api/auth/signup/verify-otp",
        { fullName: "No Record", email: emailC, password: "Password123!", otp: "abc" },
        400,
        "Enter the 6-digit verification code",
      ],
      [
        "verify-otp without an active code",
        "/api/auth/signup/verify-otp",
        { fullName: "No Record", email: emailC, password: "Password123!", otp: "123456" },
        400,
        "No active verification code. Please request a new one.",
      ],
      ["login missing fields", "/api/auth/login", {}, 400, "Email and password are required"],
      [
        "login non-string password",
        "/api/auth/login",
        { email: emailA, password: 123456 },
        400,
        "Email and password are required",
      ],
      [
        "login unknown user",
        "/api/auth/login",
        { email: "nobody@example.com", password: "Password123!" },
        400,
        "Invalid credentials",
      ],
    ];
    for (const [name, route, body, status, message] of invalidCases) {
      const res = await api(route, { method: "POST", body });
      equal(`${name} -> ${status}`, [res.status, res.data.message], [status, message]);
    }

    // ------------------------------------------------------------------
    // OTP issuance, storage, cooldown, limits and single-use
    // ------------------------------------------------------------------
    const otpA = await requestOtp({
      fullName: "Test User A",
      email: `CueChat.E2E.${stamp}.A@Example.com`,
      password: "Password123!",
    });
    equal("send-otp normalizes email and hides devMode=false -> devMode true", [
      otpA.res.status,
      otpA.res.data.email,
      otpA.res.data.devMode,
      otpA.res.data.expiresInSeconds,
      otpA.res.data.resendAfterSeconds,
    ], [200, emailA, true, 600, 60]);
    check(
      "send-otp response never leaks the code or hash",
      !JSON.stringify(otpA.res.data).includes(otpA.code) &&
        !("otp" in otpA.res.data) &&
        !("otpHash" in otpA.res.data)
    );

    const otpRecord = await Otp.findOne({ email: emailA, purpose: "signup" }).lean();
    check("OTP record is stored for the signup purpose", Boolean(otpRecord));
    check(
      "OTP is stored only as a 64-char HMAC hash, never plaintext",
      /^[a-f0-9]{64}$/.test(otpRecord.otpHash) &&
        otpRecord.otpHash !== otpA.code &&
        otpRecord.otpHash === hashOtp(emailA, otpA.code)
    );
    check(
      "OTP expiry is ~10 minutes and attempts start at 0",
      otpRecord.attempts === 0 &&
        Math.abs(otpRecord.expiresAt.getTime() - Date.now() - 10 * 60 * 1000) < 15000
    );

    const cooldown = await api("/api/auth/signup/send-otp", {
      method: "POST",
      body: { fullName: "Test User A", email: emailA, password: "Password123!" },
    });
    check(
      "immediate resend is rate-limited with retryAfter",
      cooldown.status === 429 && cooldown.data.retryAfter > 0 && cooldown.data.retryAfter <= 60,
      `${cooldown.status} ${JSON.stringify(cooldown.data)}`
    );

    // hourly request limit (simulate 5 requests already made in the current window)
    await Otp.updateOne(
      { email: emailA, purpose: "signup" },
      { $set: { requestCount: 5, lastSentAt: new Date(Date.now() - 61000), windowStartedAt: new Date() } }
    );
    const hourlyLimit = await api("/api/auth/signup/send-otp", {
      method: "POST",
      body: { fullName: "Test User A", email: emailA, password: "Password123!" },
    });
    equal("6th OTP request in an hour -> 429", [hourlyLimit.status, hourlyLimit.data.message], [
      429,
      "Too many verification codes requested. Please try again later.",
    ]);

    // wrong attempts: fresh code, 4 wrong tries, 5th locks and deletes the record
    const freshA = await requestOtp({
      fullName: "Test User A",
      email: emailA,
      password: "Password123!",
    });
    const verifyPayloadA = {
      fullName: "Test User A",
      email: emailA,
      password: "Password123!",
      otp: "000000",
    };
    const firstWrong = await api("/api/auth/signup/verify-otp", {
      method: "POST",
      body: verifyPayloadA,
    });
    equal("wrong OTP -> 400 with remaining attempts", [
      firstWrong.status,
      firstWrong.data.message,
    ], [400, "Incorrect verification code. 4 attempts remaining."]);
    const attemptsAfterFirst = await Otp.findOne({ email: emailA }).lean();
    equal("wrong OTP increments stored attempts", attemptsAfterFirst.attempts, 1);

    for (const remaining of [3, 2, 1]) {
      const wrong = await api("/api/auth/signup/verify-otp", {
        method: "POST",
        body: verifyPayloadA,
      });
      equal(`wrong OTP reports ${remaining} attempts remaining`, [
        wrong.status,
        wrong.data.message,
      ], [400, `Incorrect verification code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`]);
    }
    const locked = await api("/api/auth/signup/verify-otp", {
      method: "POST",
      body: verifyPayloadA,
    });
    equal("5th wrong OTP locks the code -> 429", [locked.status, locked.data.message], [
      429,
      "Too many incorrect attempts. Please request a new code.",
    ]);
    equal(
      "locked OTP record is deleted",
      await Otp.countDocuments({ email: emailA }),
      0
    );
    const afterLockout = await api("/api/auth/signup/verify-otp", {
      method: "POST",
      body: { ...verifyPayloadA, otp: freshA.code },
    });
    equal("old code no longer works after lockout", afterLockout.status, 400);

    // expired code
    const expiredOtp = await requestOtp({
      fullName: "Test User A",
      email: emailA,
      password: "Password123!",
    });
    await Otp.updateOne({ email: emailA }, { $set: { expiresAt: new Date(Date.now() - 1000) } });
    const expiredRes = await api("/api/auth/signup/verify-otp", {
      method: "POST",
      body: {
        fullName: "Test User A",
        email: emailA,
        password: "Password123!",
        otp: expiredOtp.code,
      },
    });
    equal("expired OTP -> 400", [expiredRes.status, expiredRes.data.message], [
      400,
      "Verification code expired. Please request a new one.",
    ]);
    equal("expired OTP record is cleaned up", await Otp.countDocuments({ email: emailA }), 0);

    // successful verification creates the account and consumes the code
    const signupA = await signup(emailA, "Test User A", "Password123!");
    equal("valid OTP creates account -> 201", signupA.verifyRes.status, 201);
    check(
      "signup response omits password and hash",
      Boolean(signupA.verifyRes.data._id) &&
        signupA.verifyRes.data.email === emailA &&
        signupA.verifyRes.data.fullName === "Test User A" &&
        !("password" in signupA.verifyRes.data) &&
        !("otpHash" in signupA.verifyRes.data)
    );
    check("signup sets an HttpOnly jwt cookie", /HttpOnly/i.test(signupA.verifyRes.setCookies.join(";")));
    const userAId = signupA.verifyRes.data._id;
    const dbUserA = await User.findById(userAId).lean();
    check(
      "stored password is bcrypt-hashed, not plaintext",
      dbUserA.password !== "Password123!" && /^\$2[aby]\$/.test(dbUserA.password)
    );
    equal("signup consumes the OTP record", await Otp.countDocuments({ email: emailA }), 0);

    const duplicateVerify = await api("/api/auth/signup/verify-otp", {
      method: "POST",
      body: { fullName: "Test User A", email: emailA, password: "Password123!", otp: signupA.code },
    });
    equal("reusing a consumed signup code is rejected", [
      duplicateVerify.status,
      duplicateVerify.data.message,
    ], [400, "Email already exists"]);
    const duplicateSend = await api("/api/auth/signup/send-otp", {
      method: "POST",
      body: { fullName: "Test User A", email: emailA, password: "Password123!" },
    });
    equal("send-otp for an existing account -> 400", [
      duplicateSend.status,
      duplicateSend.data.message,
    ], [400, "Email already exists"]);

    // concurrent verification of the same code creates exactly one account
    const otpC = await requestOtp({
      fullName: "Concurrent User C",
      email: emailC,
      password: "Password123!",
    });
    const concurrentBody = {
      fullName: "Concurrent User C",
      email: emailC,
      password: "Password123!",
      otp: otpC.code,
    };
    const [race1, race2] = await Promise.all([
      api("/api/auth/signup/verify-otp", { method: "POST", body: concurrentBody }),
      api("/api/auth/signup/verify-otp", { method: "POST", body: concurrentBody }),
    ]);
    const raceStatuses = [race1.status, race2.status].sort((a, b) => a - b);
    equal("concurrent OTP verification creates exactly one account", raceStatuses, [201, 400]);
    equal("only one account exists for the race email", await User.countDocuments({ email: emailC }), 1);
    await Otp.deleteMany({ email: emailC });

    // ------------------------------------------------------------------
    // Login / session / logout
    // ------------------------------------------------------------------
    const cookieA = signupA.cookie;
    const authCheck = await api("/api/auth/check", { cookie: cookieA });
    equal("GET /api/auth/check with cookie -> 200", authCheck.status, 200);
    check("auth check never returns password", !("password" in authCheck.data));

    const loginWrong = await api("/api/auth/login", {
      method: "POST",
      body: { email: emailA, password: "WrongPassword1!" },
    });
    equal("login wrong password -> 400 Invalid credentials", [
      loginWrong.status,
      loginWrong.data.message,
    ], [400, "Invalid credentials"]);

    const loginOk = await api("/api/auth/login", {
      method: "POST",
      body: { email: `  CueChat.E2E.${stamp}.A@EXAMPLE.COM  `, password: "Password123!" },
    });
    equal("login is case-insensitive and trims email", [
      loginOk.status,
      loginOk.data.email,
      "password" in loginOk.data,
    ], [200, emailA, false]);
    check("login sets an HttpOnly jwt cookie", /HttpOnly/i.test(loginOk.setCookies.join(";")));

    const logoutRes = await api("/api/auth/logout", { method: "POST", cookie: cookieA });
    check(
      "logout clears the jwt cookie",
      logoutRes.status === 200 &&
        logoutRes.setCookies.some((value) => value.startsWith("jwt=;")),
      JSON.stringify(logoutRes.setCookies)
    );

    // ------------------------------------------------------------------
    // Auto-reply settings validation
    // ------------------------------------------------------------------
    const unauthAutoReply = await api("/api/auth/update-auto-reply", {
      method: "PUT",
      body: { isEnabled: true },
    });
    equal("update-auto-reply unauthenticated -> 401", unauthAutoReply.status, 401);

    const autoReplyValidation = [
      ["empty body", {}, 400, "Nothing to update"],
      ["non-boolean isEnabled", { isEnabled: "yes" }, 400, "isEnabled must be a boolean"],
      ["non-string message", { message: 42 }, 400, "Auto-reply message must be a string"],
      ["whitespace message", { message: "   " }, 400, "Auto-reply message cannot be empty"],
      [
        "overlong message",
        { message: "x".repeat(301) },
        400,
        "Auto-reply message must be 300 characters or less",
      ],
    ];
    for (const [name, body, status, message] of autoReplyValidation) {
      const res = await api("/api/auth/update-auto-reply", {
        method: "PUT",
        cookie: cookieA,
        body,
      });
      equal(`auto-reply ${name} -> ${status}`, [res.status, res.data.message], [status, message]);
    }
    const autoReplySet = await api("/api/auth/update-auto-reply", {
      method: "PUT",
      cookie: cookieA,
      body: { isEnabled: true, message: "  Away testing  " },
    });
    equal("auto-reply valid update trims message and returns user", [
      autoReplySet.status,
      autoReplySet.data.autoReply,
      "password" in autoReplySet.data,
    ], [200, { isEnabled: true, message: "Away testing" }, false]);
    const autoReplyToggle = await api("/api/auth/update-auto-reply", {
      method: "PUT",
      cookie: cookieA,
      body: { isEnabled: false },
    });
    equal("auto-reply partial toggle preserves message", autoReplyToggle.data.autoReply, {
      isEnabled: false,
      message: "Away testing",
    });

    // profile validation (no external Cloudinary upload in tests)
    const profileMissing = await api("/api/auth/update-profile", {
      method: "PUT",
      cookie: cookieA,
      body: {},
    });
    equal("update-profile without image -> 400", [
      profileMissing.status,
      profileMissing.data.message,
    ], [400, "Profile pic is required"]);
    const unauthProfile = await api("/api/auth/update-profile", { method: "PUT", body: {} });
    equal("update-profile unauthenticated -> 401", unauthProfile.status, 401);

    // ------------------------------------------------------------------
    // Second user, contacts, messaging and pagination
    // ------------------------------------------------------------------
    const signupB = await signup(emailB, "Test User B", "Password123!");
    equal("second user signup -> 201", signupB.verifyRes.status, 201);
    const userBId = signupB.verifyRes.data._id;
    const cookieB = signupB.cookie;

    const contactsA = await api("/api/messages/contacts", { cookie: cookieA });
    check(
      "contacts includes the other user but not self",
      contactsA.status === 200 &&
        contactsA.data.some((user) => user._id === userBId) &&
        !contactsA.data.some((user) => user._id === userAId)
    );
    check(
      "contacts expose only public fields (no email/password/autoReply)",
      contactsA.data.every(
        (user) =>
          Object.keys(user).sort().join(",") === "_id,fullName,profilePic"
      ),
      JSON.stringify(contactsA.data[0])
    );

    const chatsBefore = await api("/api/messages/chats", { cookie: cookieA });
    equal("chats is empty before any messages", [chatsBefore.status, chatsBefore.data], [200, []]);
    const badMessagesId = await api("/api/messages/not-an-object-id", { cookie: cookieA });
    equal("get messages with invalid id -> 400", [badMessagesId.status, badMessagesId.data.message], [
      400,
      "Invalid user id",
    ]);

    const sendBadReceiver = await api("/api/messages/send/not-an-id", {
      method: "POST",
      cookie: cookieA,
      body: { text: "hi" },
    });
    equal("send message invalid receiver -> 400", [
      sendBadReceiver.status,
      sendBadReceiver.data.message,
    ], [400, "Invalid receiver id"]);

    const sendEmpty = await api(`/api/messages/send/${userBId}`, {
      method: "POST",
      cookie: cookieA,
      body: {},
    });
    equal("send empty message -> 400", [sendEmpty.status, sendEmpty.data.message], [
      400,
      "Text or image is required.",
    ]);

    const sendSelf = await api(`/api/messages/send/${userAId}`, {
      method: "POST",
      cookie: cookieA,
      body: { text: "talking to myself" },
    });
    equal("send message to self -> 400", [sendSelf.status, sendSelf.data.message], [
      400,
      "Cannot send messages to yourself.",
    ]);

    const sendMissingReceiver = await api(`/api/messages/send/${new mongoose.Types.ObjectId()}`, {
      method: "POST",
      cookie: cookieA,
      body: { text: "hello nobody" },
    });
    equal("send message to missing user -> 404", [
      sendMissingReceiver.status,
      sendMissingReceiver.data.message,
    ], [404, "Receiver not found."]);

    const msg1 = await api(`/api/messages/send/${userBId}`, {
      method: "POST",
      cookie: cookieA,
      body: { text: "Hello B" },
    });
    equal("send message creates message -> 201", [
      msg1.status,
      msg1.data.senderId,
      msg1.data.receiverId,
      msg1.data.text,
    ], [201, userAId, userBId, "Hello B"]);
    const msg2 = await api(`/api/messages/send/${userAId}`, {
      method: "POST",
      cookie: cookieB,
      body: { text: "Hi A" },
    });
    equal("B can reply to A -> 201", [msg2.status, msg2.data.text], [201, "Hi A"]);

    const chatsA = await api("/api/messages/chats", { cookie: cookieA });
    check(
      "chat partners lists B with only public fields",
      chatsA.status === 200 &&
        chatsA.data.length === 1 &&
        chatsA.data[0]._id === userBId &&
        Object.keys(chatsA.data[0]).sort().join(",") === "_id,fullName,profilePic"
    );
    const chatsB = await api("/api/messages/chats", { cookie: cookieB });
    check("chat partners for B lists A", chatsB.data.length === 1 && chatsB.data[0]._id === userAId);

    const history = await api(`/api/messages/${userBId}`, { cookie: cookieA });
    equal("message history is returned oldest-first", [
      history.status,
      history.data.map((m) => m.text),
    ], [200, ["Hello B", "Hi A"]]);

    for (const text of ["m3", "m4", "m5", "m6"]) {
      const res = await api(`/api/messages/send/${userBId}`, {
        method: "POST",
        cookie: cookieA,
        body: { text },
      });
      assert.equal(res.status, 201);
    }
    const page1 = await api(`/api/messages/${userBId}?limit=2&page=1`, { cookie: cookieA });
    const page2 = await api(`/api/messages/${userBId}?limit=2&page=2`, { cookie: cookieA });
    const page3 = await api(`/api/messages/${userBId}?limit=2&page=3`, { cookie: cookieA });
    const page4 = await api(`/api/messages/${userBId}?limit=2&page=4`, { cookie: cookieA });
    equal("pagination page 1 returns newest 2 messages oldest-first", page1.data.map((m) => m.text), ["m5", "m6"]);
    equal("pagination page 2 returns previous 2 messages", page2.data.map((m) => m.text), ["m3", "m4"]);
    equal("pagination page 3 returns oldest 2 messages", page3.data.map((m) => m.text), ["Hello B", "Hi A"]);
    equal("pagination beyond last page returns empty array", page4.data, []);

    // auto-reply for an offline receiver with auto-reply enabled
    const bAuto = await api("/api/auth/update-auto-reply", {
      method: "PUT",
      cookie: cookieB,
      body: { isEnabled: true, message: "Auto reply from B" },
    });
    equal("B enables auto-reply", bAuto.data.autoReply, {
      isEnabled: true,
      message: "Auto reply from B",
    });
    const beforeCount = await Message.countDocuments({
      $or: [
        { senderId: userAId, receiverId: userBId },
        { senderId: userBId, receiverId: userAId },
      ],
    });
    const pingB = await api(`/api/messages/send/${userBId}`, {
      method: "POST",
      cookie: cookieA,
      body: { text: "Ping while away" },
    });
    equal("message to offline user sends -> 201", pingB.status, 201);
    await waitFor(async () => {
      const count = await Message.countDocuments({
        senderId: userBId,
        receiverId: userAId,
        text: "Auto reply from B",
      });
      return count === 1;
    }, 6000, "offline auto-reply message");
    pass("offline receiver auto-reply is saved ~1.5s after the message");
    const afterCount = await Message.countDocuments({
      $or: [
        { senderId: userAId, receiverId: userBId },
        { senderId: userBId, receiverId: userAId },
      ],
    });
    equal("offline auto-reply adds exactly one message", afterCount, beforeCount + 2);

    // ------------------------------------------------------------------
    // Socket.IO authentication, presence, multi-tab delivery and auto-reply push
    // ------------------------------------------------------------------
    const rejectNoAuth = await expectSocketRejected("");
    check(
      "socket without cookie is rejected",
      /Unauthorized/i.test(rejectNoAuth.message),
      rejectNoAuth.message
    );
    const rejectBadAuth = await expectSocketRejected("jwt=invalid.token.value");
    check(
      "socket with invalid cookie is rejected",
      /Unauthorized/i.test(rejectBadAuth.message),
      rejectBadAuth.message
    );

    // enable A's auto-reply only now: while A is online below it must NOT fire (regression guard)
    const enableAAutoReply = await api("/api/auth/update-auto-reply", {
      method: "PUT",
      cookie: cookieA,
      body: { isEnabled: true },
    });
    equal("A re-enables auto-reply keeping the saved message", enableAAutoReply.data.autoReply, {
      isEnabled: true,
      message: "Away testing",
    });

    const tabA1 = await openSocket(cookieA);
    await waitFor(() => Array.isArray(tabA1.state.online) && tabA1.state.online.includes(userAId), 5000, "A online");
    pass("authenticated socket connects and receives online users");
    const tabA2 = await openSocket(cookieA);
    const tabB = await openSocket(cookieB);
    await waitFor(
      () =>
        tabB.state.online?.includes(userAId) &&
        tabB.state.online?.includes(userBId) &&
        tabA2.state.online?.includes(userAId),
      5000,
      "both users online"
    );
    pass("online presence lists both connected users");

    const liveSend = await api(`/api/messages/send/${userAId}`, {
      method: "POST",
      cookie: cookieB,
      body: { text: "Socket hello" },
    });
    equal("send message while receiver online -> 201", liveSend.status, 201);
    await waitFor(
      () =>
        tabA1.state.messages.some((m) => m.text === "Socket hello") &&
        tabA2.state.messages.some((m) => m.text === "Socket hello"),
      5000,
      "message delivered to both A tabs"
    );
    pass("newMessage is pushed to every tab of the receiver");

    // since A is online, A's enabled auto-reply must not fire
    await sleep(2200);
    const autoRepliesWhileOnline = await Message.countDocuments({
      senderId: userAId,
      receiverId: userBId,
      text: "Away testing",
    });
    equal("auto-reply does not fire while the receiver is online", autoRepliesWhileOnline, 0);

    // closing one tab keeps A online via the second tab
    tabA1.socket.close();
    await sleep(500);
    equal(
      "closing one of two tabs keeps the user online",
      tabA2.state.online?.includes(userAId),
      true
    );

    const secondTabSend = await api(`/api/messages/send/${userAId}`, {
      method: "POST",
      cookie: cookieB,
      body: { text: "Second tab only" },
    });
    equal("send to multi-tab user -> 201", secondTabSend.status, 201);
    await waitFor(
      () => tabA2.state.messages.some((m) => m.text === "Second tab only"),
      5000,
      "second tab receives message"
    );
    pass("remaining tab still receives real-time messages after first tab closes");

    // closing the last tab marks A offline, so B's next message triggers A's auto-reply
    tabA2.socket.close();
    await waitFor(
      () => Array.isArray(tabB.state.online) && !tabB.state.online.includes(userAId),
      5000,
      "A offline"
    );
    pass("closing the last tab removes the user from online users");

    const offlinePush = await api(`/api/messages/send/${userAId}`, {
      method: "POST",
      cookie: cookieB,
      body: { text: "Offline ping" },
    });
    equal("send message to now-offline user -> 201", offlinePush.status, 201);
    await waitFor(
      () => tabB.state.messages.some((m) => m.senderId === userAId && m.text === "Away testing"),
      6000,
      "auto-reply pushed to B socket"
    );
    pass("auto-reply is saved and pushed to sender in real time");

    // ------------------------------------------------------------------
    // AI reply suggestions endpoint (validation, optional live call)
    // ------------------------------------------------------------------
    const unauthSuggestion = await api("/api/messages/reply-suggestions", {
      method: "POST",
      body: { transcript: "hi" },
    });
    equal("reply-suggestions unauthenticated -> 401", unauthSuggestion.status, 401);
    for (const [name, body] of [
      ["missing transcript", {}],
      ["empty transcript", { transcript: "   " }],
      ["non-string transcript", { transcript: 123 }],
    ]) {
      const res = await api("/api/messages/reply-suggestions", {
        method: "POST",
        cookie: cookieA,
        body,
      });
      equal(`reply-suggestions ${name} -> 400`, [res.status, res.data.message], [
        400,
        "Transcript is required",
      ]);
    }
    if (process.env.RUN_LIVE_AI === "1") {
      const live = await api("/api/messages/reply-suggestions", {
        method: "POST",
        cookie: cookieA,
        body: {
          transcript: "Me: Are we still on for tonight?\nAarav: Yes! 8pm at the usual place?",
        },
      });
      check(
        "live AI suggestions return 3 non-empty strings",
        live.status === 200 &&
          Array.isArray(live.data.suggestions) &&
          live.data.suggestions.length === 3 &&
          live.data.suggestions.every((s) => typeof s === "string" && s.trim().length > 0),
        `${live.status} ${JSON.stringify(live.data)}`
      );
    } else {
      console.log("  SKIP  live AI suggestion call (set RUN_LIVE_AI=1 to run)");
    }

    console.log(`\nAll ${passed.length} end-to-end checks passed.`);
  } finally {
    for (const socket of sockets) {
      try {
        socket.close();
      } catch {
        // ignore
      }
    }
    try {
      child.kill();
    } catch {
      // ignore
    }
    try {
      const testUsers = await User.find({ email: { $regex: emailPrefix } }).select("_id").lean();
      const ids = testUsers.map((user) => user._id);
      if (ids.length) {
        await Message.deleteMany({
          $or: [{ senderId: { $in: ids } }, { receiverId: { $in: ids } }],
        });
        await User.deleteMany({ _id: { $in: ids } });
      }
      await Otp.deleteMany({ email: { $regex: emailPrefix } });
    } finally {
      await mongoose.disconnect();
    }
  }
});
