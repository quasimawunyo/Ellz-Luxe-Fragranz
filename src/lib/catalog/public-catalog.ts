import type { CatalogProduct, StoreSettings } from "@/lib/catalog/types";

/** Wholesale cost stays on the shop desk. The public catalogue does not carry it. */
export function omitWholesaleCost(product: CatalogProduct): CatalogProduct {
  return {
    ...product,
    variants: product.variants.map((variant) => {
      const rest = { ...variant };
      delete rest.costPriceMinor;
      return rest;
    }),
  };
}

/** Bank and MoMo account details stay on the shop desk. */
export function omitPaySecrets(settings: StoreSettings): StoreSettings {
  return {
    ...settings,
    momoNumber: "",
    momoMerchantId: "",
    bankName: "",
    bankAccount: "",
  };
}
