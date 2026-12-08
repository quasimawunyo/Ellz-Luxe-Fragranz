import "server-only";

import { notifyAnnexOfOrder } from "@/lib/notify/order";
import { getOrderById, recordOrderEvent, settlePaidOrderStock } from "@/lib/orders/store";

export const PAID_EMAIL_NOTE = "Confirmation email sent to the customer and the annex.";

export async function sendPaidOrderEmails(orderId: string) {
  const order = await getOrderById(orderId);
  if (!order || order.paymentStatus !== "paid") return;
  if (order.events.some((event) => event.note === PAID_EMAIL_NOTE)) return;
  try {
    const sent = await notifyAnnexOfOrder(order);
    if (!sent.customerOk || !sent.annexOk) return;
    await recordOrderEvent({
      orderId,
      eventType: "note",
      note: PAID_EMAIL_NOTE,
      actorEmail: "Shop",
    });
  } catch {
    await recordOrderEvent({
      orderId,
      eventType: "note",
      note: "The confirmation email could not be sent.",
      actorEmail: "Shop",
    });
  }
}

export async function finalizePaidOrder(orderId: string) {
  await settlePaidOrderStock(orderId);
  await sendPaidOrderEmails(orderId);
}
