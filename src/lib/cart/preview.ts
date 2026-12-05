import type { ResolvedCartLine } from "@/lib/cart/types";
import { bottleSizeLabel } from "@/lib/catalog/helpers";
import type { ProductVariant } from "@/lib/catalog/types";
import { lineTotalMinor } from "@/lib/money";
import { maxPurchasable } from "@/lib/stock";

export function previewCartLine(input: {
  variant: Pick<ProductVariant, "id" | "sku" | "label" | "sizeMl" | "priceMinor" | "trackStock" | "stockQuantity">;
  productId: string;
  productName: string;
  productSlug: string;
  imageUrl?: string | null;
  imageAlt?: string | null;
}): ResolvedCartLine {
  return {
    variantId: input.variant.id,
    quantity: 1,
    sku: input.variant.sku,
    label: bottleSizeLabel(input.variant) || input.variant.label,
    productId: input.productId,
    productName: input.productName,
    productSlug: input.productSlug,
    imageUrl: input.imageUrl || "https://images.ellzluxefragranz.com/images/products/citrus.jpg",
    imageAlt: input.imageAlt || input.productName,
    unitMinor: input.variant.priceMinor,
    lineMinor: lineTotalMinor(input.variant.priceMinor, 1),
    stock: input.variant.trackStock ? input.variant.stockQuantity : maxPurchasable(input.variant),
    available: input.variant.trackStock ? input.variant.stockQuantity : null,
    maxQuantity: maxPurchasable(input.variant),
  };
}
