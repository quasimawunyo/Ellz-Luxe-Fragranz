import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { readInboundMessages, whatsappSignatureMatches } from "@/lib/whatsapp/cloud";

describe("WhatsApp webhook", () => {
  it("reads a customer text and ignores status events", () => {
    const messages = readInboundMessages({
      entry: [
        {
          changes: [
            {
              value: {
                metadata: { phone_number_id: "123" },
                statuses: [{ id: "status", status: "delivered" }],
                messages: [{ id: "wamid.1", from: "233593634512", type: "text", text: { body: "Hello" } }],
              },
            },
          ],
        },
      ],
    });
    expect(messages).toEqual([
      { messageId: "wamid.1", from: "233593634512", phoneNumberId: "123", type: "text", text: "Hello" },
    ]);
  });

  it("accepts only the signature of the raw body", () => {
    const body = "{\"ok\":true}";
    const secret = "shop-secret";
    const signature = `sha256=${createHmac("sha256", secret).update(body).digest("hex")}`;
    expect(whatsappSignatureMatches(body, signature, secret)).toBe(true);
    expect(whatsappSignatureMatches(body, signature, "other")).toBe(false);
    expect(whatsappSignatureMatches(`${body} `, signature, secret)).toBe(false);
  });
});
