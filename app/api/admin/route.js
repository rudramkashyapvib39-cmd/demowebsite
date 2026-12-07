import { NextResponse } from "next/server";
import { getSessionUser } from "../../../lib/security";
import {
  getServices,
  listAllRegistrations,
  listAuditLogs,
  logAudit,
  updateAppointmentDecision,
  updateServicePriceOrStatus,
} from "../../../lib/store";

export const dynamic = "force-dynamic";

function isPrivileged(session) {
  return Boolean(session && (session.role === "admin" || session.role === "super_admin"));
}

export async function GET() {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!isPrivileged(session)) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });

  const [registrations, services, auditLogs] = await Promise.all([
    listAllRegistrations(),
    getServices({ includeInactive: true }),
    listAuditLogs(),
  ]);

  return NextResponse.json({ registrations, services, auditLogs });
}

export async function POST(req) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!isPrivileged(session)) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });

  const body = await req.json().catch(() => ({}));
  if (body.type === "appointment") {
    const updated = await updateAppointmentDecision({
      appNo: body.appNo,
      appointmentStatus: body.appointmentStatus,
      visitDate: body.visitDate,
      adminNote: body.adminNote,
      actorEmail: session.email,
    });
    if (!updated) return NextResponse.json({ error: "Registration not found." }, { status: 404 });
    return NextResponse.json({ ok: true, registration: updated });
  }

  if (body.type === "service") {
    const feePaise = typeof body.fee_inr === "number" ? Math.round(body.fee_inr * 100) : undefined;
    const svc = await updateServicePriceOrStatus(body.id, {
      fee_paise: feePaise,
      active: typeof body.active === "boolean" ? body.active : undefined,
      description: typeof body.description === "string" ? body.description : undefined,
    });
    if (!svc) return NextResponse.json({ error: "Service not found." }, { status: 404 });
    await logAudit({
      actorEmail: session.email,
      action: "service_updated",
      target: svc.name,
      details: `fee_paise=${svc.fee_paise} active=${svc.active}`,
    });
    return NextResponse.json({ ok: true, service: svc });
  }

  return NextResponse.json({ error: "Unsupported admin action." }, { status: 400 });
}
