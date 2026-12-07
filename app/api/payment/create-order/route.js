import crypto from "crypto";
import { NextResponse } from "next/server";
import { razorpay } from "../../../../lib/razorpay";
import { getSessionUser } from "../../../../lib/security";
import { getRegistrationById, savePaymentOrder } from "../../../../lib/store";

export async function POST(req) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Please log in to complete payment." }, { status: 401 });
  }

  const { registrationId } = await req.json().catch(() => ({}));
  const reg = await getRegistrationById(registrationId);
  if (!reg) {
    return NextResponse.json({ error: "Registration not found." }, { status: 404 });
  }
  if (reg.user_id !== session.uid && session.role !== "admin") {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }
  if (reg.status === "confirmed") {
    return NextResponse.json({ error: "Registration is already confirmed." }, { status: 400 });
  }

  const hasLiveOrTestKeys = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

  if (hasLiveOrTestKeys) {
    const order = await razorpay().orders.create({
      amount: reg.amount_paise,
      currency: "INR",
      receipt: `reg_${reg.id}`,
      notes: { registration_id: String(reg.id), application_no: reg.application_no },
    });
    await savePaymentOrder({ registrationId: reg.id, orderId: order.id, amountPaise: reg.amount_paise });
    return NextResponse.json({
      demoMode: false,
      orderId: order.id,
      amount: reg.amount_paise,
      keyId: process.env.RAZORPAY_KEY_ID,
      name: reg.name,
      email: reg.email,
      phone: reg.phone,
      service: reg.service_name,
      applicationNo: reg.application_no,
    });
  }

  // Demo Razorpay Checkout simulation when keys are not yet configured
  const demoOrderId = `order_demo_${crypto.randomBytes(6).toString("hex")}`;
  await savePaymentOrder({ registrationId: reg.id, orderId: demoOrderId, amountPaise: reg.amount_paise });
  return NextResponse.json({
    demoMode: true,
    orderId: demoOrderId,
    amount: reg.amount_paise,
    keyId: "rzp_test_DEMO_MODE",
    name: reg.name,
    email: reg.email,
    phone: reg.phone,
    service: reg.service_name,
    applicationNo: reg.application_no,
  });
}
