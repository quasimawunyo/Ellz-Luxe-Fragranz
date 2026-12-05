import { describe, expect, it } from "vitest";
import { escapeIlike } from "@/lib/coupon-code";

describe("coupon code lookup", () => {
  it("escapes like wildcards so a typed percent never matches every code", () => {
    expect(escapeIlike("%")).toBe("\\%");
    expect(escapeIlike("a_b")).toBe("a\\_b");
    expect(escapeIlike("100% off")).toBe("100\\% off");
    expect(escapeIlike("a\\b")).toBe("a\\\\b");
    expect(escapeIlike("SAVE10")).toBe("SAVE10");
  });
});
