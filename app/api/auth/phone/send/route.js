import { NextResponse } from "next/server";
import { checkRateLimit, clientKey, normalizePhone } from "../../../../../lib/security";
import { issueOtp } from "../../../../../lib/members";
import { sendSmsOtp } from "../../../../../lib/sms";

export async function POST(req) {
  const { phone: raw } = await req.json().catch(() => ({}));
  const phone = normalizePhone(raw);
  if (!phone) return NextResponse.json({ error: "Enter a valid 10-digit Indian mobile number." }, { status: 400 });

  const a = checkRateLimit(`otp-ip:${clientKey(req)}`, 15, 600_000);
  const b = checkRateLimit(`otp-phone:${phone}`, 3, 600_000);
  if (!a.allowed || !b.allowed) return NextResponse.json({ error: "Too many OTP requests. Please wait a few minutes." }, { status: 429 });

  try {
    const code = await issueOtp({ channel: "phone", target: phone, purpose: "login" });
    const r = await sendSmsOtp(phone, code);
    return NextResponse.json({ ok: true, demoMode: r.demoMode, demoOtp: r.demoOtp });
  } catch (e) {
    return NextResponse.json({ error: e.message || "Could not send the OTP." }, { status: 502 });
  }
}
