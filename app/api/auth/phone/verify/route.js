import { NextResponse } from "next/server";
import { attachSessionCookie, checkRateLimit, clientKey, normalizePhone } from "../../../../../lib/security";
import { consumeOtp, findOrCreateMember } from "../../../../../lib/members";
import { logAudit } from "../../../../../lib/store";

export async function POST(req) {
  const { phone: raw, otp } = await req.json().catch(() => ({}));
  const phone = normalizePhone(raw);
  if (!phone || !/^[0-9]{6}$/.test(String(otp || "").trim())) return NextResponse.json({ error: "Enter your phone number and the 6-digit OTP." }, { status: 400 });
  if (!checkRateLimit(`otpv:${clientKey(req)}`, 20, 600_000).allowed) return NextResponse.json({ error: "Too many attempts. Please wait." }, { status: 429 });

  const r = await consumeOtp({ channel: "phone", target: phone, purpose: "login", code: String(otp).trim() });
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: 400 });

  const user = await findOrCreateMember(phone);
  if (!user.is_active) return NextResponse.json({ error: "This account is disabled. Contact the lab." }, { status: 403 });
  await logAudit({ actorEmail: phone, action: "member_login", target: phone });
  const res = NextResponse.json({ ok: true });
  attachSessionCookie(res, user);
  return res;
}
