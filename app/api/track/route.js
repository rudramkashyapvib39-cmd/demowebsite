import { NextResponse } from "next/server";
import { checkCaptcha } from "../../../lib/captcha";
import { checkRateLimit, clientKey, getSessionUser } from "../../../lib/security";
import { getRegistrationByAppNo } from "../../../lib/store";

const statusLabel = {
  awaiting_payment: "Awaiting payment",
  pending_payment: "Payment pending",
  confirmed: "Confirmed",
  registered: "Confirmed",
  cancelled: "Cancelled",
  completed: "Completed",
};

const apptLabel = {
  awaiting_review: "Awaiting administrator review",
  approved: "Appointment approved",
  alternative_offered: "Alternative slot proposed",
  rejected: "Rejected",
  checked_in: "Checked in",
  completed: "Completed",
};

export async function POST(req) {
  const ip = clientKey(req);
  const rl = checkRateLimit(`track:${ip}`, 15, 5 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many tracking requests. Try again shortly." }, { status: 429 });
  }

  const { trackId, answer, token } = await req.json().catch(() => ({}));
  if (!checkCaptcha(token, answer)) {
    return NextResponse.json({ error: "Incorrect or expired CAPTCHA code. Please try again." }, { status: 400 });
  }

  const reg = await getRegistrationByAppNo(trackId);
  if (!reg) {
    return NextResponse.json({ error: "No application found for this Registration ID." }, { status: 404 });
  }

  const session = await getSessionUser();
  const isOwner = Boolean(session && (session.uid === reg.user_id || session.role === "admin"));
  const canDownloadPdf = isOwner && (reg.status === "confirmed" || reg.status === "registered" || reg.status === "completed");

  return NextResponse.json({
    applicationNo: reg.application_no,
    name: isOwner ? reg.name : `${reg.name.slice(0, 2)}***`,
    service: reg.service_name,
    status: statusLabel[reg.status] || reg.status,
    paymentStatus: reg.payment_status || (reg.amount_paise === 0 ? "free" : "pending"),
    appointmentStatus: apptLabel[reg.appointment_status] || reg.appointment_status,
    visitDate: reg.visit_date || "Pending administrator confirmation",
    preferredSlot1: isOwner ? reg.preferred_slot_1 : undefined,
    approvedBy: isOwner ? reg.approved_by : undefined,
    approvedAt: isOwner ? reg.approved_at : undefined,
    adminNote: isOwner ? reg.admin_note : undefined,
    isOwner,
    canDownloadPdf,
    pdfUrl: canDownloadPdf ? `/api/documents/${encodeURIComponent(reg.application_no)}` : null,
  });
}
