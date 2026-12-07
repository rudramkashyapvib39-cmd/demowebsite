import { NextResponse } from "next/server";
import { getSessionUser, isValidEmail } from "../../../lib/security";
import { createRegistrationRecord, getServiceById, logAudit } from "../../../lib/store";

export async function POST(req) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json(
      { error: "Authentication required. Please log in with your Gmail before registering.", requiresAuth: true },
      { status: 401 }
    );
  }

  const b = await req.json().catch(() => ({}));
  const name = String(b.name || "").trim();
  const phone = String(b.phone || "").trim();
  const email = String(b.email || session.email || "").trim().toLowerCase();
  const address = String(b.address || "").trim();
  const serviceId = Number(b.serviceId);
  const preferredSlot1 = String(b.preferredSlot1 || "").trim();
  const preferredSlot2 = String(b.preferredSlot2 || "").trim();
  const termsAccepted = Boolean(b.termsAccepted);

  if (!name || !address || !/^[0-9]{10}$/.test(phone) || !isValidEmail(email) || !serviceId || !preferredSlot1) {
    return NextResponse.json(
      { error: "Please fill all required fields, a 10-digit phone number, service, and preferred slot 1." },
      { status: 400 }
    );
  }
  if (!termsAccepted) {
    return NextResponse.json(
      { error: "Please accept the MotionX Lab terms and conditions before submitting." },
      { status: 400 }
    );
  }

  // Price and service details always come from server-side catalog/DB, never from browser.
  const service = await getServiceById(serviceId);
  if (!service) {
    return NextResponse.json({ error: "Selected service is unavailable." }, { status: 400 });
  }

  const reg = await createRegistrationRecord({
    userId: session.uid,
    name,
    phone,
    email,
    address,
    service,
    preferredSlot1,
    preferredSlot2,
    termsVersion: "v1.0",
  });

  await logAudit({
    actorEmail: session.email,
    action: "registration_created",
    target: reg.application_no,
    details: `${service.name} (${service.fee_paise} paise)`,
  });

  return NextResponse.json({
    ok: true,
    free: service.fee_paise === 0,
    registrationId: reg.id,
    applicationNo: reg.application_no,
  });
}
