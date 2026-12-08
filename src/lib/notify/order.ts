import "server-only";

import { env } from "@/lib/env";
import { getStoreSettings } from "@/lib/catalog/queries";
import { annexOrderNotice, ghanaWaDigits, type AnnexOrderNotice } from "@/lib/whatsapp";
import { customerOrderEmailText } from "@/lib/notify/messages";
import { configuredSender, replyAddress, resendErrorMessage } from "@/lib/notify/resend";
import { recordOrderEvent } from "@/lib/orders/store";
import type { StoreOrder } from "@/lib/orders/types";

export function orderToAnnexNotice(order: StoreOrder): AnnexOrderNotice {
  return {
    orderNumber: order.orderNumber,
    fullName: order.fullName,
    phone: order.phone,
    email: order.email,
    region: order.region,
    locality: order.locality,
    addressLine: order.addressLine,
    deliveryMethod: order.deliveryMethod,
    paymentStatus: order.paymentStatus,
    notes: order.notes,
    currencyCode: order.currencyCode,
    totalMinor: order.totalMinor,
    shippingMinor: order.shippingMinor,
    discountMinor: order.discountMinor,
    couponCode: order.couponCode,
    items: order.items.map((item) => ({
      productName: item.productName,
      variantLabel: item.variantLabel,
      quantity: item.quantity,
    })),
  };
}

async function postJson(url: string, body: unknown, headers: Record<string, string> = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

type SendResult = { ok: true } | { ok: false; reason: string };

async function sendResend(to: string, subject: string, text: string, replyTo?: string): Promise<SendResult> {
  const recipient = to.trim();
  if (!recipient) return { ok: false, reason: "No recipient." };
  const from = configuredSender(env.orderNotifyFrom);
  if (!env.resendApiKey || !from) return { ok: false, reason: "Order email is not set up." };
  const reply = replyAddress(replyTo);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${env.resendApiKey}`,
      },
      body: JSON.stringify({
        from,
        to: [recipient],
        subject,
        text,
        ...(reply ? { reply_to: reply } : {}),
      }),
      signal: controller.signal,
    });
    if (response.ok) return { ok: true };
    return { ok: false, reason: resendErrorMessage(response.status, await response.text()) };
  } catch {
    return { ok: false, reason: "The email service did not answer." };
  } finally {
    clearTimeout(timer);
  }
}

async function noteMailFailure(orderId: string, note: string) {
  await recordOrderEvent({ orderId, eventType: "note", note });
}

async function webhookAnnex(notice: AnnexOrderNotice, body: string) {
  if (!env.orderNotifyWebhookUrl) return;
  await postJson(env.orderNotifyWebhookUrl, { text: body, order: notice });
}

async function ntfyAnnex(body: string, orderId: string, orderNumber: string) {
  if (!env.orderNtfyTopic) return;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    await fetch(`https://ntfy.sh/${encodeURIComponent(env.orderNtfyTopic)}`, {
      method: "POST",
      headers: {
        title: `EllzLuxe order ${orderNumber}`,
        click: `${env.siteUrl.replace(/\/$/, "")}/admin/orders/${orderId}`,
        priority: "high",
        tags: "package",
      },
      body,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

async function callMeBot(phone: string, body: string) {
  if (!env.callMeBotApiKey) return;
  const digits = ghanaWaDigits(phone);
  const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(digits)}&text=${encodeURIComponent(body)}&apikey=${encodeURIComponent(env.callMeBotApiKey)}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function notifyAnnexOfOrder(order: StoreOrder) {
  const settings = await getStoreSettings();
  const notice = orderToAnnexNotice(order);
  const adminUrl = `${env.siteUrl.replace(/\/$/, "")}/admin/orders/${order.id}`;
  const body = `${annexOrderNotice(notice)}\nAdmin: ${adminUrl}`;
  const customerText = customerOrderEmailText(notice, {
    siteUrl: env.siteUrl,
    contactPhone: settings.contactPhone,
  });
  const customerMail = await sendResend(
    order.email,
    `EllzLuxe Fragranz order ${order.orderNumber}`,
    customerText,
    settings.contactEmail,
  );
  const annexMail = await sendResend(settings.contactEmail, `New EllzLuxe order ${order.orderNumber}`, body, order.email);
  await Promise.allSettled([
    webhookAnnex(notice, body),
    callMeBot(settings.contactPhone, body),
    ntfyAnnex(body, order.id, order.orderNumber),
  ]);
  if (annexMail.ok && customerMail.ok) return { customerOk: true, annexOk: true };
  const note =
    !annexMail.ok && !customerMail.ok && annexMail.reason === customerMail.reason
      ? `Order email was not sent to the annex or the customer. ${annexMail.reason}`
      : [
          annexMail.ok ? "" : `The annex email was not sent. ${annexMail.reason}`,
          customerMail.ok ? "" : `The customer email was not sent. ${customerMail.reason}`,
        ]
          .filter(Boolean)
          .join(" ");
  await noteMailFailure(order.id, note);
  return { customerOk: customerMail.ok, annexOk: annexMail.ok };
}

export async function notifyCustomerOfFulfilment(order: StoreOrder, status: "out_for_delivery" | "ready_for_pickup") {
  const ready = status === "ready_for_pickup";
  const subject = ready
    ? `EllzLuxe Fragranz order ${order.orderNumber} is ready for pickup`
    : `EllzLuxe Fragranz order ${order.orderNumber} is on the way`;
  const text = ready
    ? `Your order ${order.orderNumber} is ready for pickup at Ells Luxe Annex, Pantang. WhatsApp 0593634512 when you are on the way.`
    : `Your order ${order.orderNumber} is out for delivery. WhatsApp 0593634512 if you need to meet the rider.`;
  try {
    const settings = await getStoreSettings();
    const result = await sendResend(order.email, subject, text, settings.contactEmail);
    if (result.ok) return true;
    await noteMailFailure(order.id, `The customer was not emailed. ${result.reason}`);
  } catch {
    await noteMailFailure(order.id, "The customer was not emailed. The email service did not answer.");
  }
  return false;
}
