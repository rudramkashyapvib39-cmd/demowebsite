import { NextResponse } from "next/server";
import { buildRegistrationCertificatePdf } from "../../../../lib/pdfGenerator";
import { getSessionUser } from "../../../../lib/security";
import { getRegistrationByAppNo, logAudit } from "../../../../lib/store";
import { getSlot } from "../../../../lib/members";

export const dynamic = "force-dynamic";

export async function GET(_req, { params }) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Authentication required to download certificate." }, { status: 401 });
  }

  const { appNo } = await params;
  const reg = await getRegistrationByAppNo(decodeURIComponent(appNo || ""));
  if (!reg) {
    return NextResponse.json({ error: "Registration certificate not found." }, { status: 404 });
  }

  // BOLA / IDOR protection: only the owner or an admin can download this PDF
  if (reg.user_id !== session.uid && session.role !== "admin" && session.role !== "super_admin") {
    return NextResponse.json({ error: "Forbidden: you do not have access to this certificate." }, { status: 403 });
  }

  const slot = await getSlot(reg.preferred_slot_1);
  if (slot) reg.preferred_slot_1 = slot.label;

  if (reg.status !== "confirmed" && reg.status !== "registered" && reg.status !== "completed") {
    return NextResponse.json(
      { error: "Certificate is generated only after registration/payment confirmation." },
      { status: 400 }
    );
  }

  const pdfBuffer = buildRegistrationCertificatePdf(reg);
  await logAudit({
    actorEmail: session.email,
    action: "certificate_downloaded",
    target: reg.application_no,
  });

  return new NextResponse(pdfBuffer, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${reg.application_no}-certificate.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
