import { NextResponse } from "next/server";
import {
  attachSessionCookie,
  checkRateLimit,
  clientKey,
  isValidEmail,
  normalizeEmail,
  verifyPassword,
} from "../../../../lib/security";
import { findUserByEmail, logAudit } from "../../../../lib/store";

export async function POST(req) {
  const ip = clientKey(req);
  const body = await req.json().catch(() => ({}));
  const email = normalizeEmail(body.email);
  const password = String(body.password || "");

  const rl = checkRateLimit(`login:${ip}:${email}`, 8, 5 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many login attempts. Please wait ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  if (!isValidEmail(email) || !password) {
    return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
  }

  const user = await findUserByEmail(email);
  if (!user || !user.is_active || !verifyPassword(password, user.password_hash)) {
    await logAudit({ actorEmail: email || "unknown", action: "login_failed", target: email });
    return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
  }

  await logAudit({ actorEmail: user.email, action: "login_success", target: user.email });
  const res = NextResponse.json({
    ok: true,
    user: { id: user.id, email: user.email, name: user.name, role: user.role },
  });
  attachSessionCookie(res, user);
  return res;
}
