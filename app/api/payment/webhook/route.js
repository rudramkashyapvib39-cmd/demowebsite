import { NextResponse } from "next/server";
import { verifyWebhookSignature } from "../../../../lib/razorpay";
import { markPaid } from "../../../../lib/payments";
import { logAudit } from "../../../../lib/store";

export async function POST(req) {
  const raw = await req.text();
  if (!process.env.RAZORPAY_WEBHOOK_SECRET || !verifyWebhookSignature(raw, req.headers.get("x-razorpay-signature"))) {
    return NextResponse.json({ error: "Bad signature" }, { status: 400 });
  }
  const evt = JSON.parse(raw);
  const eventId = req.headers.get("x-razorpay-event-id") || `${evt.event}_${evt.payload?.payment?.entity?.id || ""}`;

  if (evt.event === "payment.captured") {
    const p = evt.payload.payment.entity;
    const appNo = await markPaid(p.order_id, p.id, eventId);
    await logAudit({
      actorEmail: "razorpay_webhook",
      action: "webhook_payment_captured",
      target: appNo || p.order_id,
      details: `event=${eventId}`,
    });
  }
  return NextResponse.json({ ok: true });
}
