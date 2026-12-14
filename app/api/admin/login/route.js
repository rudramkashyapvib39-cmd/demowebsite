import { NextResponse } from "next/server";
import { attachSessionCookie, checkRateLimit, clientKey, verifyPassword } from "../../../../lib/security";
import { ensureAdminFromEnv, findAdmin } from "../../../../lib/members";
import { logAudit } from "../../../../lib/store";

export async function POST(req) {
  const { id, password } = await req.json().catch(() => ({}));
  if (!checkRateLimit(`adminlogin:${clientKey(req)}`, 8, 600_000).allowed) return NextResponse.json({ error: "Too many attempts. Please wait a few minutes." }, { status: 429 });
  if (!(await ensureAdminFromEnv())) return NextResponse.json({ error: "Admin is not configured. Set ADMIN_ID and ADMIN_PASSWORD (min 8 chars) in .env.local and restart." }, { status: 500 });
  const u = await findAdmin(id);
  if (!u || !u.is_active || !verifyPassword(password, u.password_hash)) {
    await logAudit({ actorEmail: String(id || "").slice(0, 60), action: "admin_login_failed" });
    return NextResponse.json({ error: "Incorrect admin ID or password." }, { status: 401 });
  }
  await logAudit({ actorEmail: u.email, action: "admin_login" });
  const res = NextResponse.json({ ok: true });
  attachSessionCookie(res, u);
  return res;
}
