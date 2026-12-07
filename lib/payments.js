import { markPaymentPaid } from "./store";

export async function markPaid(orderId, paymentId, eventId = null) {
  return markPaymentPaid({ orderId, paymentId, eventId });
}
