import { NextResponse } from "next/server";
import { getServices } from "../../../lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const services = await getServices();
  return NextResponse.json({ services });
}
