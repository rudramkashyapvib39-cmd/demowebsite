import { NextResponse } from "next/server";
import { checkRateLimit, getSessionUser, isValidEmail, normalizeEmail } from "../../../../../lib/security";
import { issueOtp } from "../../../../../lib/members";
import { sendOtpEmail } from "../../../../../lib/email";

export async function POST(req) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Please log in with your phone number first." }, { status: 401 });
  const { email: raw } = await req.json().catch(() => ({}));
  const email = normalizeEmail(raw);
  if (!isValidEmail(email)) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  if (!checkRateLimit(`emailotp:${session.uid}`, 4, 600_000).allowed) return NextResponse.json({ error: "Too many requests. Please wait a few minutes." }, { status: 429 });
  try {
    const code = await issueOtp({ channel: "email", target: `${session.uid}|${email}`, purpose: "verify-email" });
    const r = await sendOtpEmail({ to: email, otp: code });
    return NextResponse.json({ ok: true, demoMode: r.demoMode, demoOtp: r.demoOtp });
  } catch (e) {
    return NextResponse.json({ error: e.message || "Could not send the email." }, { status: 502 });
  }
}
