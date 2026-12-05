import { describe, expect, it } from "vitest";
import { couponDiscount, escapeIlike, type CouponRow } from "@/lib/coupon-code";

function coupon(overrides: Partial<CouponRow> = {}): CouponRow {
  return {
    id: "coupon",
    code: "SAVE10",
    discount_type: "percent",
    value_minor: 10,
    starts_at: null,
    expires_at: null,
    max_uses: null,
    uses_count: 0,
    minimum_order_minor: null,
    active: true,
    ...overrides,
  };
}

describe("coupon code lookup", () => {
  it("escapes like wildcards so a typed percent never matches every code", () => {
    expect(escapeIlike("%")).toBe("\\%");
    expect(escapeIlike("a_b")).toBe("a\\_b");
    expect(escapeIlike("100% off")).toBe("100\\% off");
    expect(escapeIlike("a\\b")).toBe("a\\\\b");
    expect(escapeIlike("SAVE10")).toBe("SAVE10");
  });
});

describe("coupon discount", () => {
  const lines = [{ lineMinor: 10_001, onSale: false }];

  it("takes a percent off the eligible goods and rounds down to the pesewa", () => {
    expect(couponDiscount(coupon(), lines)).toEqual({ discountMinor: 1000, code: "SAVE10" });
  });

  it("takes a fixed amount in pesewas", () => {
    expect(couponDiscount(coupon({ discount_type: "fixed", value_minor: 2500, code: "LESS" }), lines)).toEqual({
      discountMinor: 2500,
      code: "LESS",
    });
  });

  it("refuses a code until the goods reach the minimum spend", () => {
    const result = couponDiscount(coupon({ minimum_order_minor: 20_000 }), lines);
    expect(result).toEqual({ error: "Spend GH₵200.00 or more to use this code." });
  });

  it("refuses a discount that would wipe out the goods", () => {
    const result = couponDiscount(coupon({ discount_type: "fixed", value_minor: 10_001 }), lines);
    expect(result).toEqual({ error: "That code is not valid." });
  });

  it("counts unpaid holds against the last use", () => {
    const result = couponDiscount(coupon({ max_uses: 1, uses_count: 0 }), lines, Date.now(), 1);
    expect(result).toEqual({ error: "That code has been used up." });
  });
});
