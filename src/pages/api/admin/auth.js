import crypto from "crypto";
import nodemailer from "nodemailer";
import clientPromise from "@/lib/mongodb";
import {
  ADMIN_EMAIL,
  COOKIE,
  codesMatch,
  createSession,
  hashCode,
  isValidSession,
  sessionCookie,
} from "@/lib/adminAuth";

const CODE_MS = 10 * 60 * 1000;
const RESEND_MS = 60 * 1000;
const MAX_ATTEMPTS = 5;

async function sendCode(code) {
  const { SMTP_USER, SMTP_PASS, SMTP_HOST } = process.env;
  if (!SMTP_USER || !SMTP_PASS) {
    if (process.env.NODE_ENV !== "production") {
      console.log(`[admin] verification code: ${code}`);
      return;
    }
    throw new Error("Email is not configured (SMTP_USER / SMTP_PASS)");
  }
  const transport = SMTP_HOST
    ? nodemailer.createTransport({ host: SMTP_HOST, port: 465, secure: true, auth: { user: SMTP_USER, pass: SMTP_PASS } })
    : nodemailer.createTransport({ service: "gmail", auth: { user: SMTP_USER, pass: SMTP_PASS } });
  await transport.sendMail({
    from: `Learnica Admin <${SMTP_USER}>`,
    to: ADMIN_EMAIL,
    subject: `Learnica admin code: ${code}`,
    text: `Your Learnica admin sign-in code is ${code}. It expires in 10 minutes. If you did not ask for it, ignore this email.`,
  });
}

export default async function handler(req, res) {
  if (req.method === "GET") {
    return res.json({ authenticated: isValidSession(req.cookies?.[COOKIE]) });
  }
  if (req.method === "DELETE") {
    res.setHeader("Set-Cookie", `${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`);
    return res.json({ ok: true });
  }
  if (req.method !== "POST") return res.status(405).json({ message: "Method Not Allowed" });

  const { action, email, code } = req.body || {};
  if (String(email || "").trim().toLowerCase() !== ADMIN_EMAIL) {
    return res.status(403).json({ message: "This email is not allowed to access the admin panel." });
  }

  try {
    const otps = (await clientPromise).db("learnica").collection("admin_otps");
    const now = Date.now();

    if (action === "send") {
      const current = await otps.findOne({ _id: ADMIN_EMAIL });
      if (current && now - current.sentAt < RESEND_MS) {
        return res.status(429).json({ message: "Wait a minute before asking for another code." });
      }
      const fresh = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
      await otps.replaceOne(
        { _id: ADMIN_EMAIL },
        { hash: hashCode(fresh), sentAt: now, expires: now + CODE_MS, attempts: 0 },
        { upsert: true }
      );
      await sendCode(fresh);
      return res.json({ message: "Code sent." });
    }

    if (action === "verify") {
      const entry = await otps.findOne({ _id: ADMIN_EMAIL });
      if (!entry || entry.expires < now || entry.attempts >= MAX_ATTEMPTS) {
        await otps.deleteOne({ _id: ADMIN_EMAIL });
        return res.status(401).json({ message: "Code expired. Ask for a new one." });
      }
      if (!/^\d{6}$/.test(String(code)) || !codesMatch(code, entry.hash)) {
        await otps.updateOne({ _id: ADMIN_EMAIL }, { $inc: { attempts: 1 } });
        const left = MAX_ATTEMPTS - entry.attempts - 1;
        return res.status(401).json({ message: `Wrong code. ${left} ${left === 1 ? "try" : "tries"} left.` });
      }
      await otps.deleteOne({ _id: ADMIN_EMAIL });
      res.setHeader("Set-Cookie", sessionCookie(createSession()));
      return res.json({ authenticated: true });
    }

    return res.status(400).json({ message: "Unknown action" });
  } catch (error) {
    console.error("Admin auth error:", error);
    return res.status(500).json({ message: error.message || "Internal Server Error" });
  }
}
