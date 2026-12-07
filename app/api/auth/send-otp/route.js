import { NextResponse } from "next/server";
import {
  checkRateLimit,
  clientKey,
  generateOtpCode,
  hashOtp,
  isValidGmail,
  normalizeEmail,
} from "../../../../lib/security";
import { findUserByEmail, logAudit, saveOtpRecord } from "../../../../lib/store";
import { sendOtpEmail } from "../../../../lib/email";

export async function POST(req) {
  const ip = clientKey(req);
  const body = await req.json().catch(() => ({}));
  const email = normalizeEmail(body.email);
  const purpose = body.purpose === "reset" ? "reset" : "signup";

  const rl = checkRateLimit(`otp:${ip}:${email}`, 5, 10 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many OTP requests. Please wait ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  if (!isValidGmail(email)) {
    return NextResponse.json(
      { error: "Please enter a valid @gmail.com address." },
      { status: 400 }
    );
  }

  const existing = await findUserByEmail(email);
  if (purpose === "signup" && existing) {
    return NextResponse.json(
      { error: "An account already exists for this Gmail. Please sign in or use Forgot Password." },
      { status: 409 }
    );
  }
  if (purpose === "reset" && !existing) {
    return NextResponse.json(
      { error: "No account found for this Gmail address." },
      { status: 404 }
    );
  }

  const otp = generateOtpCode();
  const otpHash = hashOtp(email, purpose, otp);
  const expiresAt = new Date(Date.now() + 10 * 60_000);

  await saveOtpRecord({ email, purpose, otpHash, expiresAt });
  const delivery = await sendOtpEmail({ to: email, otp, purpose });
  await logAudit({ actorEmail: email, action: `otp_sent_${purpose}`, target: email });

  return NextResponse.json({
    ok: true,
    message: delivery.demoMode
      ? "OTP generated in demo mode (configure RESEND_API_KEY for live Gmail delivery)."
      : "Verification OTP sent to your Gmail address.",
    demoOtp: delivery.demoOtp,
  });
}
