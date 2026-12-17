import { describe, expect, it } from "vitest";
import { readChatTicket, signChatTicket } from "@/lib/chat-ticket";

const secret = "test-secret";
const ip = "203.0.113.9";

describe("chat ticket", () => {
  it("accepts a pass for the visitor who loaded the page", () => {
    const now = Date.parse("2026-12-17T12:00:00.000Z");
    const token = signChatTicket(secret, ip, now);
    expect(readChatTicket(token, secret, ip, now + 1000)).toMatch(/^[a-f0-9]{32}$/);
  });

  it("refuses a copied pass, a later hour, and a changed pass", () => {
    const now = Date.parse("2026-12-17T12:00:00.000Z");
    const token = signChatTicket(secret, ip, now);
    expect(readChatTicket(token, secret, "198.51.100.4", now + 1000)).toBeNull();
    expect(readChatTicket(token, secret, ip, now + 3 * 60 * 60 * 1000)).toBeNull();
    expect(readChatTicket(`${token}00`, secret, ip, now + 1000)).toBeNull();
    expect(readChatTicket("", secret, ip, now)).toBeNull();
  });
});
