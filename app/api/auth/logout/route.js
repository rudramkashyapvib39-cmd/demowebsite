import { NextResponse } from "next/server";
import { clearSessionCookie, getSessionUser } from "../../../../lib/security";
import { logAudit } from "../../../../lib/store";

export async function POST() {
  const user = await getSessionUser();
  if (user) {
    await logAudit({ actorEmail: user.email, action: "logout", target: user.email });
  }
  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res);
  return res;
}
