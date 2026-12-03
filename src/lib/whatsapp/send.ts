import "server-only";

import { env } from "@/lib/env";

const GRAPH = "https://graph.facebook.com/v22.0";

export function whatsappRepliesConfigured() {
  return Boolean(env.whatsappToken && env.whatsappPhoneNumberId && env.whatsappVerifyToken && env.whatsappAppSecret);
}

async function graph(body: unknown) {
  const response = await fetch(`${GRAPH}/${env.whatsappPhoneNumberId}/messages`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${env.whatsappToken}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(`WhatsApp returned ${response.status}.`);
  }
}

export async function showWhatsAppTyping(messageId: string) {
  await graph({
    messaging_product: "whatsapp",
    status: "read",
    message_id: messageId,
    typing_indicator: { type: "text" },
  });
}

export async function sendWhatsAppText(to: string, body: string) {
  await graph({
    messaging_product: "whatsapp",
    to,
    type: "text",
    text: { preview_url: false, body: body.slice(0, 4000) },
  });
}
