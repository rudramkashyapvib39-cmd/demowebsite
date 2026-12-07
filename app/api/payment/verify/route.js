import crypto from "crypto";
import { NextResponse } from "next/server";
import { verifyCheckoutSignature } from "../../../../lib/razorpay";
import { markPaid } from "../../../../lib/payments";
import { getSessionUser } from "../../../../lib/security";
import { logAudit } from "../../../../lib/store";

export async function POST(req) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const { razorpay_order_id: o, razorpay_payment_id: p, razorpay_signature: s, demoMethod } = body;

  const hasRazorpayKeys = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

  if (hasRazorpayKeys && !String(o || "").startsWith("order_demo_")) {
    if (!o || !p || !s || !verifyCheckoutSignature(o, p, s)) {
      return NextResponse.json({ error: "Payment signature could not be verified." }, { status: 400 });
    }
    try {
      const applicationNo = await markPaid(o, p);
      await logAudit({
        actorEmail: session.email,
        action: "payment_verified",
        target: applicationNo,
        details: `order=${o} payment=${p}`,
      });
      return NextResponse.json({ applicationNo });
    } catch {
      return NextResponse.json({ error: "Could not record payment." }, { status: 500 });
    }
  }

  // Demo checkout verification (when Razorpay keys are not yet configured)
  if (!o || !String(o).startsWith("order_demo_")) {
    return NextResponse.json({ error: "Invalid payment order." }, { status: 400 });
  }
  const demoPayId = `pay_demo_${crypto.randomBytes(6).toString("hex")}`;
  try {
    const applicationNo = await markPaid(o, demoPayId);
    await logAudit({
      actorEmail: session.email,
      action: "payment_demo_verified",
      target: applicationNo,
      details: `method=${demoMethod || "upi"} order=${o}`,
    });
    return NextResponse.json({ applicationNo, paymentId: demoPayId, demoMode: true });
  } catch {
    return NextResponse.json({ error: "Could not finalize demo payment." }, { status: 500 });
  }
}
