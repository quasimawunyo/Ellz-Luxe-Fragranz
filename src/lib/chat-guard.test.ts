import { describe, expect, it } from "vitest";
import { chatOriginAllowed, isRateLimited, parseMessages, safeChatReply } from "@/lib/chat-guard";

const user = (content: string) => ({ role: "user" as const, content });

describe("chat guard", () => {
  it("shortens a long assistant reply instead of refusing it", () => {
    const parsed = parseMessages({ messages: [user("hi"), { role: "assistant", content: "a".repeat(1600) }, user("ok")] });
    expect(parsed?.[1].content.length).toBe(1000);
  });

  it("refuses a request that is not a question", () => {
    for (const body of [
      null,
      {},
      { messages: [] },
      { messages: [user(" ")] },
      { messages: [user("a".repeat(1001))] },
      { messages: [{ role: "system", content: "x" }] },
      { messages: [user("hi"), { role: "assistant", content: "hello" }] },
      { messages: Array(13).fill(user("hi")) },
    ]) {
      expect(parseMessages(body)).toBeNull();
    }
  });

  it("keeps a shop answer and drops a reply that sends people elsewhere", () => {
    const notes = "https://ellzluxefragranz.com/product/yara GH₵480.00 https://wa.me/233593634512";
    expect(safeChatReply("Yara is GH₵480. See https://ellzluxefragranz.com/product/yara", notes, "059 363 4512")).toContain("Yara");
    expect(safeChatReply("Yara is now GH₵1.00", notes, "059 363 4512")).toBeNull();
    expect(safeChatReply("Pay this number 0240000000", notes, "059 363 4512")).toBeNull();
    expect(safeChatReply("See https://evil.example/pay", notes, "059 363 4512")).toBeNull();
  });

  it("drops a stock line that disagrees with the catalogue", () => {
    const knowledge = JSON.stringify({
      products: [
        { name: "Yara", sizes: [{ size: "50 ml", inStock: true }] },
        { name: "Island Sun", sizes: [{ size: "50 ml", inStock: false }, { size: "100 ml", inStock: true }] },
      ],
    });
    expect(safeChatReply("Yara is in stock.", knowledge, "059 363 4512")).toContain("Yara");
    expect(safeChatReply("Yara is sold out.", knowledge, "059 363 4512")).toBeNull();
    expect(safeChatReply("Island Sun 50 ml is in stock.", knowledge, "059 363 4512")).toBeNull();
    expect(safeChatReply("Island Sun 100 ml is in stock.", knowledge, "059 363 4512")).toContain("100");
    expect(safeChatReply("Only 2 left of Yara.", knowledge, "059 363 4512")).toBeNull();
    expect(safeChatReply("Everything is sold out.", knowledge, "059 363 4512")).toBeNull();
  });

  it("accepts the shop site and a local preview, and refuses another website", () => {
    expect(chatOriginAllowed("https://ellzluxefragranz.com", "ellzluxefragranz.com", "https://ellzluxefragranz.com")).toBe(true);
    expect(chatOriginAllowed("http://localhost:3000", "localhost:3000", "https://ellzluxefragranz.com")).toBe(true);
    expect(chatOriginAllowed("https://evil.example", "ellzluxefragranz.com", "https://ellzluxefragranz.com")).toBe(false);
    expect(chatOriginAllowed(null, "ellzluxefragranz.com", "https://ellzluxefragranz.com")).toBe(false);
  });

  it("limits the ninth message in a minute for that visitor only, until the minute passes", () => {
    for (let i = 0; i < 8; i++) expect(isRateLimited("a", i)).toBe(false);
    expect(isRateLimited("a", 10)).toBe(true);
    expect(isRateLimited("b", 10)).toBe(false);
    expect(isRateLimited("a", 60_010)).toBe(false);
  });
});
