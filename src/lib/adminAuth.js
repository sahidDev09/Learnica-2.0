import crypto from "crypto";

export const ADMIN_EMAIL = "iamsahidofficial99@gmail.com";
export const COOKIE = "learnica_admin";
const SESSION_MS = 8 * 60 * 60 * 1000;

const secret = () => {
  const s = process.env.ADMIN_SESSION_SECRET || process.env.CLERK_SECRET_KEY;
  if (!s) throw new Error("Set ADMIN_SESSION_SECRET in .env.local");
  return s;
};

const hmac = (value) => crypto.createHmac("sha256", secret()).update(value).digest("hex");

const safeEqual = (a, b) =>
  a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

export const hashCode = (code) => hmac(`code:${code}`);
export const codesMatch = (code, hash) => safeEqual(hashCode(String(code)), hash);

export function createSession(now = Date.now()) {
  const exp = now + SESSION_MS;
  return `${exp}.${hmac(`${ADMIN_EMAIL}:${exp}`)}`;
}

export function isValidSession(token, now = Date.now()) {
  const [exp, sig] = String(token || "").split(".");
  if (!exp || !sig || Number(exp) < now) return false;
  return safeEqual(sig, hmac(`${ADMIN_EMAIL}:${exp}`));
}

export const sessionCookie = (token) =>
  `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_MS / 1000}${
    process.env.NODE_ENV === "production" ? "; Secure" : ""
  }`;

// Returns true when the request carries a valid admin session, otherwise answers 401.
export function requireAdmin(req, res) {
  if (isValidSession(req.cookies?.[COOKIE])) return true;
  res.status(401).json({ message: "Admin login required" });
  return false;
}
