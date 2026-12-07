import { NextResponse } from "next/server";
import {
  attachSessionCookie,
  checkRateLimit,
  clientKey,
  hashPassword,
  isValidGmail,
  normalizeEmail,
} from "../../../../lib/security";
import { consumeVerifiedOtp, logAudit, upsertUserWithPassword } from "../../../../lib/store";

export async function POST(req) {
  const ip = clientKey(req);
  const rl = checkRateLimit(`setpwd:${ip}`, 10, 10 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded." }, { status: 429 });
  }

  const body = await req.json().catch(() => ({}));
  const email = normalizeEmail(body.email);
  const purpose = body.purpose === "reset" ? "reset" : "signup";
  const name = String(body.name || "").trim();
  const phone = String(body.phone || "").trim();
  const password = String(body.password || "");
  const confirmPassword = String(body.confirmPassword || "");

  if (!isValidGmail(email)) {
    return NextResponse.json({ error: "Valid @gmail.com address is required." }, { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json({ error: "Password must be at least 8 characters long." }, { status: 400 });
  }
  if (password !== confirmPassword) {
    return NextResponse.json({ error: "Password and Confirm Password do not match." }, { status: 400 });
  }

  const okOtp = await consumeVerifiedOtp({ email, purpose });
  if (!okOtp) {
    return NextResponse.json(
      { error: "OTP verification expired or missing. Please verify your Gmail OTP again." },
      { status: 400 }
    );
  }

  const passwordHash = hashPassword(password);
  const user = await upsertUserWithPassword({ email, name, phone, passwordHash });
  await logAudit({
    actorEmail: email,
    action: purpose === "reset" ? "password_reset" : "account_created",
    target: email,
  });

  const res = NextResponse.json({
    ok: true,
    user: { id: user.id, email: user.email, name: user.name, role: user.role },
  });
  attachSessionCookie(res, user);
  return res;
}
