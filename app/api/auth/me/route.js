import { NextResponse } from "next/server";
import { getSessionUser } from "../../../../lib/security";
import { findUserById, listRegistrationsForUser } from "../../../../lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ user: null, registrations: [] });
  }
  const user = (await findUserById(session.uid)) || {
    id: session.uid,
    email: session.email,
    name: session.name,
    role: session.role,
  };
  const registrations = await listRegistrationsForUser(user.id);
  return NextResponse.json({ user, registrations });
}
