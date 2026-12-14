import { NextResponse } from "next/server";
import { getSessionUser, normalizeEmail } from "../../../../../lib/security";
import { consumeOtp, setVerifiedEmail } from "../../../../../lib/members";

export async function POST(req) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  const { email: raw, otp } = await req.json().catch(() => ({}));
  const email = normalizeEmail(raw);
  const r = await consumeOtp({ channel: "email", target: `${session.uid}|${email}`, purpose: "verify-email", code: String(otp || "").trim() });
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: 400 });
  const s = await setVerifiedEmail(session.uid, email);
  if (!s.ok) return NextResponse.json({ error: s.error }, { status: 409 });
  return NextResponse.json({ ok: true, email });
}
