import { NextResponse } from "next/server";
import { listSlots } from "../../../lib/members";

export const dynamic = "force-dynamic";

export async function GET(req) {
  try {
    const serviceId = new URL(req.url).searchParams.get("serviceId");
    const slots = (await listSlots({ serviceId })).filter((s) => s.remaining > 0).map(({ id, service_id, label, remaining }) => ({ id, service_id, label, remaining }));
    return NextResponse.json({ slots });
  } catch {
    return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
  }
}
