import { describe, expect, it } from "vitest";
import { parseSizeRows } from "@/lib/catalog/save-sizes";

const row = (price: string, compare = "") =>
  JSON.stringify([{ sizeMl: "50", priceCedis: price, compareAtCedis: compare, sku: "ELF-TEST-50", visible: true, stockQuantity: "1", trackStock: true }]);

describe("parseSizeRows", () => {
  it("refuses a price under GH₵50", () => {
    const parsed = parseSizeRows(row("1"), "Yara");
    expect("error" in parsed && parsed.error).toMatch(/GH₵50\.00/);
  });

  it("refuses a sale price that is not lower than the normal price", () => {
    const parsed = parseSizeRows(row("80", "80"), "Yara");
    expect("error" in parsed && parsed.error).toBe("The sale price must be lower than the normal price.");
  });

  it("accepts a normal price and a lower sale price", () => {
    const parsed = parseSizeRows(row("480", "520"), "Yara");
    expect(parsed).toMatchObject({ sizes: [{ priceMinor: 48000, compareAtMinor: 52000 }] });
  });
});
