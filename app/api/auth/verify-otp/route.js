import { NextResponse } from "next/server";
import { checkRateLimit, clientKey, isValidGmail, normalizeEmail, verifyOtpHash } from "../../../../lib/security";
import { verifyOtpAttempt } from "../../../../lib/store";

export async function POST(req) {
  const ip = clientKey(req);
  const body = await req.json().catch(() => ({}));
  const email = normalizeEmail(body.email);
  const purpose = body.purpose === "reset" ? "reset" : "signup";
  const otp = String(body.otp || "").trim();

  const rl = checkRateLimit(`votp:${ip}:${email}`, 10, 10 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many attempts. Try again later." }, { status: 429 });
  }

  if (!isValidGmail(email) || !/^[0-9]{6}$/.test(otp)) {
    return NextResponse.json({ error: "Enter a valid Gmail and 6-digit OTP." }, { status: 400 });
  }

  const res = await verifyOtpAttempt({
    email,
    purpose,
    code: otp,
    checkHash: verifyOtpHash,
  });

  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: 400 });
  }

  return NextResponse.json({ ok: true, message: "OTP verified. Please set your password." });
}
