import { describe, expect, it } from "vitest";
import { omitPaySecrets, omitWholesaleCost } from "@/lib/catalog/public-catalog";
import { DEMO_PRODUCTS, DEMO_SETTINGS } from "@/lib/catalog/seed";

describe("public catalogue", () => {
  it("drops the wholesale cost before a product reaches the shop", () => {
    const product = {
      ...DEMO_PRODUCTS[0],
      variants: [{ ...DEMO_PRODUCTS[0].variants[0], costPriceMinor: 1234 }],
    };
    const published = omitWholesaleCost(product);
    expect(published.variants[0]).not.toHaveProperty("costPriceMinor");
    expect(published.variants[0].priceMinor).toBe(product.variants[0].priceMinor);
  });

  it("drops payment account fields before settings reach the shop", () => {
    const published = omitPaySecrets({
      ...DEMO_SETTINGS,
      momoNumber: "0500000000",
      momoMerchantId: "secret-merchant",
      bankName: "Secret Bank",
      bankAccount: "000111222",
    });
    expect(published.momoNumber).toBe("");
    expect(published.momoMerchantId).toBe("");
    expect(published.bankName).toBe("");
    expect(published.bankAccount).toBe("");
    expect(published.contactPhone).toBe(DEMO_SETTINGS.contactPhone);
  });
});
