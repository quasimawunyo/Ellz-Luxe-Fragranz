import { createHmac, timingSafeEqual } from "node:crypto";

export type InboundWhatsApp = {
  messageId: string;
  from: string;
  phoneNumberId: string;
  type: string;
  text: string | null;
};

export function whatsappSignatureMatches(rawBody: string, header: string | null, appSecret: string) {
  if (!header?.startsWith("sha256=") || !appSecret) return false;
  const given = header.slice("sha256=".length).trim();
  const expected = createHmac("sha256", appSecret).update(rawBody).digest("hex");
  if (given.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}

export function readInboundMessages(payload: unknown): InboundWhatsApp[] {
  if (!payload || typeof payload !== "object") return [];
  const entries = (payload as { entry?: unknown }).entry;
  if (!Array.isArray(entries)) return [];
  const messages: InboundWhatsApp[] = [];
  for (const entry of entries) {
    const changes = (entry as { changes?: unknown }).changes;
    if (!Array.isArray(changes)) continue;
    for (const change of changes) {
      const value = (change as { value?: { metadata?: { phone_number_id?: unknown }; messages?: unknown } }).value;
      const phoneNumberId = typeof value?.metadata?.phone_number_id === "string" ? value.metadata.phone_number_id : "";
      if (!Array.isArray(value?.messages)) continue;
      for (const message of value.messages) {
        const row = message as { id?: unknown; from?: unknown; type?: unknown; text?: { body?: unknown } };
        if (typeof row.id !== "string" || typeof row.from !== "string") continue;
        messages.push({
          messageId: row.id,
          from: row.from,
          phoneNumberId,
          type: typeof row.type === "string" ? row.type : "unknown",
          text: typeof row.text?.body === "string" ? row.text.body : null,
        });
      }
    }
  }
  return messages;
}
