import { NextResponse } from "next/server";
import { getSessionUser } from "../../../lib/security";
import { getServices, listAllRegistrations, listAuditLogs, listUsers, logAudit, updateAppointmentDecision, updateUserAccess } from "../../../lib/store";
import { deleteSlot, listSlots, saveService, saveSlot, tableOverview, tableRows } from "../../../lib/members";

export const dynamic = "force-dynamic";

async function guard() {
  const s = await getSessionUser();
  if (!s) return { err: NextResponse.json({ error: "Admin login required." }, { status: 401 }) };
  if (s.role !== "admin") return { err: NextResponse.json({ error: "Administrator access required." }, { status: 403 }) };
  return { s };
}

export async function GET(req) {
  const { s, err } = await guard();
  if (err) return err;
  const table = new URL(req.url).searchParams.get("table");
  if (table) {
    try { return NextResponse.json({ rows: await tableRows(table) }); }
    catch (e) { return NextResponse.json({ error: e.message }, { status: 400 }); }
  }
  const [registrations, services, slots, users, auditLogs, tables] = await Promise.all([
    listAllRegistrations(), getServices({ includeInactive: true }), listSlots({ admin: true }),
    listUsers(), listAuditLogs(), tableOverview(),
  ]);
  const labels = new Map(slots.map((x) => [String(x.id), x.label]));
  return NextResponse.json({
    admin: { id: s.email },
    dbEngine: process.env.DATABASE_URL ? "PostgreSQL (online)" : "SQLite (data/motionx.db)",
    registrations: registrations.map((r) => ({ ...r, slot_label: labels.get(String(r.preferred_slot_1)) || r.preferred_slot_1 })),
    services, slots, users, auditLogs, tables,
  });
}

export async function POST(req) {
  const { s, err } = await guard();
  if (err) return err;
  const b = await req.json().catch(() => ({}));
  try {
    switch (b.action) {
      case "decision": {
        const r = await updateAppointmentDecision({ appNo: b.appNo, appointmentStatus: b.appointmentStatus, visitDate: b.visitDate, adminNote: b.adminNote, actorEmail: s.email });
        if (!r) return NextResponse.json({ error: "Registration not found." }, { status: 404 });
        break;
      }
      case "service_save": {
        const id = await saveService(b.service || {});
        await logAudit({ actorEmail: s.email, action: b.service?.id ? "service_updated" : "service_added", target: String(id), details: b.service?.name || "" });
        break;
      }
      case "slot_save": {
        const id = await saveSlot(b.slot || {});
        await logAudit({ actorEmail: s.email, action: b.slot?.id ? "slot_updated" : "slot_added", target: String(id), details: `${b.slot?.slot_date} ${b.slot?.start_time}-${b.slot?.end_time}` });
        break;
      }
      case "slot_delete":
        await deleteSlot(b.id);
        await logAudit({ actorEmail: s.email, action: "slot_removed", target: String(b.id) });
        break;
      case "user_access":
        await updateUserAccess({ userId: b.userId, isActive: Boolean(b.isActive), role: undefined });
        await logAudit({ actorEmail: s.email, action: "user_access", target: String(b.userId), details: b.isActive ? "enabled" : "disabled" });
        break;
      default:
        return NextResponse.json({ error: "Unknown action." }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: e.message || "Request failed." }, { status: 400 });
  }
}
