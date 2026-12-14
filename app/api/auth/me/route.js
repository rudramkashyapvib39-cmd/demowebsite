import { NextResponse } from "next/server";
import { getSessionUser } from "../../../../lib/security";
import { listRegistrationsForUser } from "../../../../lib/store";
import { getMember, listSlots } from "../../../../lib/members";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ user: null, registrations: [] });
  const u = await getMember(session.uid);
  if (!u || !u.is_active) return NextResponse.json({ user: null, registrations: [] });
  const slots = new Map((await listSlots({ admin: true })).map((s) => [String(s.id), s.label]));
  const regs = (await listRegistrationsForUser(u.id)).map((r) => ({ ...r, slot_label: slots.get(String(r.preferred_slot_1)) || r.preferred_slot_1 }));
  return NextResponse.json({
    user: { id: u.id, phone: u.phone, name: u.name, role: u.role, email: u.email_verified ? u.email : "", emailVerified: u.email_verified },
    registrations: regs,
  });
}
