import { filterProducts, isDiscounted, shopFacets, stockedCategories, stockedCollections } from "@/lib/catalog/helpers";
import type { CatalogCategory, CatalogCollection, CatalogProduct, StoreSettings } from "@/lib/catalog/types";
import { scentSlug } from "@/lib/shop-copy";
import { shopFilterSchema, type ShopFilters } from "@/lib/validations";

function oneParam(value: string | string[] | undefined) {
  const text = (Array.isArray(value) ? value[0] : value)?.trim();
  return text || undefined;
}

export function parseShopFilters(raw: Record<string, string | string[] | undefined>): ShopFilters {
  const audience = oneParam(raw.for);
  const parsed = shopFilterSchema.safeParse({
    q: oneParam(raw.q),
    collection: oneParam(raw.collection),
    category: oneParam(raw.category),
    brand: oneParam(raw.brand),
    for: audience === "him" || audience === "her" || audience === "unisex" ? audience : undefined,
    scent: oneParam(raw.scent),
    size: oneParam(raw.size),
    min: oneParam(raw.min),
    max: oneParam(raw.max),
    sort: oneParam(raw.sort),
    arrival: oneParam(raw.arrival),
    page: oneParam(raw.page),
  });
  return parsed.success ? parsed.data : { sort: "featured", page: 1 };
}

export function browseShop(
  raw: Record<string, string | string[] | undefined>,
  input: {
    collections: CatalogCollection[];
    products: CatalogProduct[];
    categories: CatalogCategory[];
    settings: StoreSettings;
  },
) {
  const filters = parseShopFilters(raw);
  const collection = input.collections.find(
    (item) => item.slug === filters.collection || item.id === filters.collection,
  );
  const scoped = { ...filters, collection: collection?.id ?? filters.collection };
  const priced = {
    ...scoped,
    min: filters.min != null ? filters.min * 100 : undefined,
    max: filters.max != null ? filters.max * 100 : undefined,
  };
  const browse = filterProducts(input.products, { ...priced, q: undefined });
  const families = input.settings.scentFamilies.map((name) => ({ slug: scentSlug(name), name }));
  return {
    filters,
    facets: shopFacets(input.products, priced, families),
    families,
    saleRunning: input.products.some(isDiscounted),
    collections: stockedCollections(input.collections, input.products),
    categories: stockedCategories(input.categories, input.products),
    browse,
  };
}
