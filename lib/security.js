import crypto from "crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE = "motionx_session";
const SESSION_TTL_SEC = 60 * 60 * 24 * 7; // 7 days

function getSecret(envName, fallbackLabel) {
  const val = process.env[envName];
  if (val && val.length >= 16) return val;
  if (!globalThis.__motionxDevSecrets) globalThis.__motionxDevSecrets = {};
  if (!globalThis.__motionxDevSecrets[fallbackLabel]) {
    globalThis.__motionxDevSecrets[fallbackLabel] = crypto
      .createHash("sha256")
      .update(`${fallbackLabel}:${process.cwd()}:${process.env.DATABASE_URL || "local"}`)
      .digest("hex");
  }
  return globalThis.__motionxDevSecrets[fallbackLabel];
}

const sessionSecret = () => getSecret("SESSION_SECRET", "session");
const otpSecret = () => getSecret("OTP_SECRET", "otp");

export function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

export function isValidGmail(email) {
  const e = normalizeEmail(email);
  return /^[a-z0-9._%+-]+@gmail\.com$/.test(e);
}

export function isValidEmail(email) {
  const e = normalizeEmail(email);
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
}

// Password hashing using scrypt with a 16-byte CSPRNG salt and constant-time verify
export function hashPassword(password) {
  const pwd = String(password || "");
  if (pwd.length < 8) throw new Error("Password must be at least 8 characters.");
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(pwd, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password, stored) {
  const parts = String(stored || "").split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, hexHash] = parts;
  const derived = crypto.scryptSync(String(password || ""), salt, 64);
  const expected = Buffer.from(hexHash, "hex");
  return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
}

// 6-digit CSPRNG OTP + HMAC-SHA256 digest
export function generateOtpCode() {
  return String(crypto.randomInt(100000, 1000000));
}

export function hashOtp(email, purpose, code) {
  return crypto
    .createHmac("sha256", otpSecret())
    .update(`${normalizeEmail(email)}|${purpose}|${String(code || "").trim()}`)
    .digest("hex");
}

export function verifyOtpHash(email, purpose, code, expectedHash) {
  const computed = Buffer.from(hashOtp(email, purpose, code), "hex");
  const expected = Buffer.from(String(expectedHash || ""), "hex");
  return computed.length === expected.length && crypto.timingSafeEqual(computed, expected);
}

// Signed stateless session token
export function createSessionToken(user) {
  const payload = {
    uid: user.id,
    email: user.email,
    name: user.name || "",
    role: user.role || "user",
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SEC,
  };
  const b64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", sessionSecret()).update(b64).digest("base64url");
  return `${b64}.${sig}`;
}

export function verifySessionToken(token) {
  const parts = String(token || "").split(".");
  if (parts.length !== 2) return null;
  const [b64, sig] = parts;
  const expected = crypto.createHmac("sha256", sessionSecret()).update(b64).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(b64, "base64url").toString("utf8"));
    if (!data.exp || data.exp < Math.floor(Date.now() / 1000)) return null;
    return data;
  } catch {
    return null;
  }
}

export async function getSessionUser() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  return verifySessionToken(token);
}

export function attachSessionCookie(res, user) {
  const token = createSessionToken(user);
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SEC,
  });
}

export function clearSessionCookie(res) {
  res.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

// Collision-resistant, non-sequential public registration ID: MXL-2026-XXXXXXXX
export function generateRegistrationId() {
  const yr = new Date().getFullYear();
  const rnd = crypto.randomBytes(4).toString("hex").toUpperCase();
  return `MXL-${yr}-${rnd}`;
}

// Simple server-side sliding rate limiter for auth, OTP, and tracking endpoints
export function checkRateLimit(key, maxRequests = 10, windowMs = 60_000) {
  if (!globalThis.__motionxRateLimits) globalThis.__motionxRateLimits = new Map();
  const store = globalThis.__motionxRateLimits;
  const now = Date.now();
  const entry = store.get(key) || [];
  const fresh = entry.filter((ts) => now - ts < windowMs);
  if (fresh.length >= maxRequests) {
    store.set(key, fresh);
    return { allowed: false, retryAfterSec: Math.ceil((fresh[0] + windowMs - now) / 1000) };
  }
  fresh.push(now);
  store.set(key, fresh);
  return { allowed: true };
}

export function clientKey(req) {
  const fwd = req.headers.get("x-forwarded-for");
  return (fwd ? fwd.split(",")[0] : req.headers.get("x-real-ip")) || "local";
}

export function normalizePhone(phone) {
  const d = String(phone || "").replace(/\D/g, "");
  const ten = d.length === 12 && d.startsWith("91") ? d.slice(2) : d.length === 11 && d.startsWith("0") ? d.slice(1) : d;
  return /^[6-9][0-9]{9}$/.test(ten) ? ten : "";
}

export function isAdminEmail(email) {
  const adminId = String(process.env.ADMIN_ID || "").trim().toLowerCase();
  if (adminId && normalizeEmail(email) === adminId) return true;
  const list = String(process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(normalizeEmail(email));
}
