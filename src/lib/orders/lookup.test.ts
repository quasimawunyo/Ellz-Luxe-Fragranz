import { describe, expect, it } from "vitest";
import { normalizeOrderNumber, orderEmailMatches, orderLookupMatches, phonesMatch } from "@/lib/orders/lookup";

describe("order lookup", () => {
  it("normalizes order numbers", () => {
    expect(normalizeOrderNumber(" elf-ab12 ")).toBe("ELF-AB12");
  });

  it("matches only when the order number and checkout phone are both right", () => {
    const stored = {
      storedNumber: "ELF-B976",
      storedPhone: "+233 20 123 4567",
    };
    expect(orderLookupMatches({ ...stored, orderNumber: " elf-b976 ", phone: "0201234567" })).toBe(true);
    expect(orderLookupMatches({ ...stored, orderNumber: "ELF-B976", phone: "0240000000" })).toBe(false);
    expect(orderLookupMatches({ ...stored, orderNumber: "ELF-OTHER", phone: "0201234567" })).toBe(false);
    expect(orderLookupMatches({ ...stored, orderNumber: "ELF-B976", phone: "" })).toBe(false);
    expect(orderLookupMatches({ ...stored, orderNumber: "ELF-B976", phone: "0201234567", isTest: true })).toBe(false);
  });

  it("matches a local phone with the same number saved in international form", () => {
    expect(phonesMatch("+233 20 123 4567", "0201234567")).toBe(true);
    expect(phonesMatch("0240000000", "0201234567")).toBe(false);
  });

  it("matches checkout emails without leaking case differences", () => {
    expect(orderEmailMatches("Ama@Example.com", "ama@example.com")).toBe(true);
    expect(orderEmailMatches("ama@example.com", "other@example.com")).toBe(false);
  });
});
