import { afterEach, describe, expect, it } from "vitest";
import { confirmDetail, type ConfirmContext } from "@/lib/orders/confirm-detail";

const savedFormData = globalThis.FormData;

afterEach(() => {
  globalThis.FormData = savedFormData;
});

function form(fields: Record<string, string>) {
  globalThis.FormData = class {
    constructor(private source: { fields: Record<string, string> }) {}
    get(name: string) {
      return this.source.fields[name] ?? null;
    }
  } as unknown as typeof FormData;
  return { fields } as unknown as HTMLFormElement;
}

const ctx: ConfirmContext = {
  currencyCode: "GHS",
  totalMinor: 48000,
  paidMinor: 20000,
  stockApplied: true,
  isTest: false,
};

describe("confirmDetail", () => {
  it("builds the payment sentence, including an unreadable amount", () => {
    expect(confirmDetail("payment", form({ amount: "12.50" }), ctx)).toBe(
      "Record a payment of GH₵12.50. Stock is not returned.",
    );
    expect(confirmDetail("payment", form({ amount: "" }), ctx)).toBe(
      "Record a payment of the amount you entered. Stock is not returned.",
    );
  });

  it("builds the cancel sentence for both stock outcomes", () => {
    expect(confirmDetail("cancel", form({ returnToStock: "on" }), ctx)).toBe(
      "Cancel this order. The order total stays GH₵480.00. Stock held for this order will be returned.",
    );
    expect(confirmDetail("cancel", form({ returnToStock: "on" }), { ...ctx, stockApplied: false })).toBe(
      "Cancel this order. The order total stays GH₵480.00. No stock was held, so nothing is returned.",
    );
    expect(confirmDetail("cancel", form({}), ctx)).toBe(
      "Cancel this order. The order total stays GH₵480.00. Stock stays as it is.",
    );
  });

  it("builds the refund sentence for both stock outcomes", () => {
    expect(confirmDetail("refund", form({ returnToStock: "on" }), ctx)).toBe(
      "Record a refund of GH₵200.00. Stock held for this order will be returned.",
    );
    expect(confirmDetail("refund", form({ returnToStock: "on" }), { ...ctx, stockApplied: false })).toBe(
      "Record a refund of GH₵200.00. No stock was held, so nothing is returned.",
    );
    expect(confirmDetail("refund", form({ returnToStock: "on" }), { ...ctx, isTest: true })).toBe(
      "Record a refund of GH₵200.00. This is a test order, so stock is not returned.",
    );
    expect(confirmDetail("refund", form({}), { ...ctx, paidMinor: 0 })).toBe(
      "Record a refund of GH₵480.00. Stock stays as it is.",
    );
  });
});
