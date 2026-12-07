import Razorpay from "razorpay";
import crypto from "crypto";

export const razorpay = () =>
  new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });

const safeEq = (a, b) => {
  const x = Buffer.from(a || ""), y = Buffer.from(b || "");
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

// Checkout signature = HMAC_SHA256(order_id + "|" + payment_id, key_secret)
export const verifyCheckoutSignature = (orderId, paymentId, signature) =>
  safeEq(crypto.createHmac("sha256", process.env.RAZORPAY_KEY_SECRET).update(`${orderId}|${paymentId}`).digest("hex"), signature);

// Webhook signature = HMAC_SHA256(raw body, webhook_secret)
export const verifyWebhookSignature = (rawBody, signature) =>
  safeEq(crypto.createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET).update(rawBody).digest("hex"), signature);
