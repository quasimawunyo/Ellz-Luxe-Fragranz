"use client";

import { useSearchParams } from "next/navigation";
import { ShopExplorer } from "@/components/shop/shop-explorer";
import { browseShop } from "@/lib/catalog/shop-browse";
import type { CatalogCategory, CatalogCollection, CatalogProduct, StoreSettings } from "@/lib/catalog/types";

export function ShopBrowser({
  products,
  collections,
  categories,
  settings,
}: {
  products: CatalogProduct[];
  collections: CatalogCollection[];
  categories: CatalogCategory[];
  settings: StoreSettings;
}) {
  const searchParams = useSearchParams();
  const raw: Record<string, string> = {};
  searchParams.forEach((value, key) => {
    raw[key] = value;
  });
  const result = browseShop(raw, { products, collections, categories, settings });
  return (
    <ShopExplorer
      products={result.browse}
      filters={result.filters}
      collections={result.collections}
      categories={result.categories}
      facets={result.facets}
      saleRunning={result.saleRunning}
    />
  );
}
