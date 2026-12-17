import { describe, expect, it } from "vitest";
import { isRateLimited, parseMessages } from "@/lib/chat-guard";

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

  it("limits the ninth message in a minute for that visitor only, until the minute passes", () => {
    for (let i = 0; i < 8; i++) expect(isRateLimited("a", i)).toBe(false);
    expect(isRateLimited("a", 10)).toBe(true);
    expect(isRateLimited("b", 10)).toBe(false);
    expect(isRateLimited("a", 60_010)).toBe(false);
  });
});
