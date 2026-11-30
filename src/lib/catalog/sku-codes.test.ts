import { describe, expect, it } from "vitest";
import { letterOptions, planSkus } from "@/lib/catalog/sku-codes";

describe("sku letters", () => {
  it("uses the examples from the bottle names", () => {
    expect(letterOptions("Extremely Unique")[0]).toBe("EU");
    expect(letterOptions("Hawas Black")[0]).toBe("HB");
    expect(letterOptions("Aventos Blue For Him")[0]).toBe("AB");
  });

  it("gives two products different letters when the short code matches", () => {
    const plan = planSkus([
      { id: "a", product: "Night Club", sizeMl: 50, oldSku: "ELF-OLD-50" },
      { id: "b", product: "Noble Crown", sizeMl: 50, oldSku: "ELF-OTHER-50" },
    ]);
    if ("error" in plan) throw new Error(plan.error);
    const codes = plan.rows.map((row) => row.newSku);
    expect(new Set(codes).size).toBe(2);
    expect(codes).toContain("ELF-NC-50");
    expect(codes.some((code) => code !== "ELF-NC-50")).toBe(true);
  });
});
