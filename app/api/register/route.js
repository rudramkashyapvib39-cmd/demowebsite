import { NextResponse } from "next/server";
import { getSessionUser } from "../../../lib/security";
import { createRegistrationRecord, getServiceById, logAudit } from "../../../lib/store";
import { getMember, getSlot } from "../../../lib/members";

export async function POST(req) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Please log in with your phone number first.", requiresAuth: true }, { status: 401 });
  const member = await getMember(session.uid);
  if (!member || !member.is_active) return NextResponse.json({ error: "Account unavailable.", requiresAuth: true }, { status: 401 });
  if (!member.email_verified) return NextResponse.json({ error: "Please verify your email address first." }, { status: 400 });

  const b = await req.json().catch(() => ({}));
  const name = String(b.name || "").trim();
  const address = String(b.address || "").trim();
  const serviceId = Number(b.serviceId);
  if (!name || !address || !serviceId || !b.slotId) return NextResponse.json({ error: "Please fill every field and choose a service and a slot." }, { status: 400 });
  if (!b.termsAccepted) return NextResponse.json({ error: "Please tick the box to accept the terms and conditions." }, { status: 400 });

  // Price and slot availability always come from the server.
  const service = await getServiceById(serviceId);
  if (!service) return NextResponse.json({ error: "Selected service is unavailable." }, { status: 400 });
  const slot = await getSlot(b.slotId);
  if (slot && slot.service_id && slot.service_id !== service.id) return NextResponse.json({ error: "That slot is not for the selected service." }, { status: 400 });
  if (!slot || !slot.active || slot.remaining < 1) return NextResponse.json({ error: "That slot is full or no longer available. Please pick another." }, { status: 409 });

  const reg = await createRegistrationRecord({
    userId: member.id, name, phone: member.phone, email: member.email, address, service,
    preferredSlot1: String(slot.id), preferredSlot2: "", termsVersion: "v1.0",
  });
  await logAudit({ actorEmail: member.phone, action: "registration_created", target: reg.application_no, details: `${service.name} (${service.fee_paise} paise) slot=${slot.label}` });
  return NextResponse.json({ ok: true, free: service.fee_paise === 0, registrationId: reg.id, applicationNo: reg.application_no });
}
