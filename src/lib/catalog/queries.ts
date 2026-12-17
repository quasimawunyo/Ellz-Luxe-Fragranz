import { cache } from "react";
import { unstable_cache } from "next/cache";
import { DEMO_CATEGORIES, DEMO_COLLECTIONS, DEMO_FAQS, DEMO_PRODUCTS, DEMO_SETTINGS } from "@/lib/catalog/seed";
import { filterProducts, homepageNewArrivals, isDiscounted, paginate, relatedProducts, shopFacets, stockedCategories, stockedCollections } from "@/lib/catalog/helpers";
import type { CatalogProduct, StoreSettings } from "@/lib/catalog/types";
import { readJsonCookie, writeJsonCookie } from "@/lib/cookies/json-cookie";
import { isSupabaseConfigured } from "@/lib/env";
import { createUserSupabase } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/admin";
import { averageRating } from "@/lib/reviews/text";
import { omitPaySecrets, omitWholesaleCost } from "@/lib/catalog/public-catalog";
import { HERO_DEFAULTS, safeHeroImage } from "@/lib/home-hero";
import { deliveryFeesFromSetting } from "@/lib/delivery/fees";
import { AUTHENTICITY_NOTE, DELIVERY_PROMISE, SCENT_FAMILIES, scentSlug, sharedDeliveryText } from "@/lib/shop-copy";
import { shopFilterSchema, type ShopFilters } from "@/lib/validations";

const STOCK_COOKIE = "elf_stock";

async function demoStockOverlay() {
  return readJsonCookie<Record<string, number>>(STOCK_COOKIE, {});
}

export async function setDemoStock(variantId: string, stock: number) {
  const overlay = await demoStockOverlay();
  overlay[variantId] = stock;
  await writeJsonCookie(STOCK_COOKIE, overlay);
}

function applyStock(products: CatalogProduct[], overlay: Record<string, number>) {
  return products.map((product) => ({
    ...product,
    variants: product.variants.map((variant) => ({
      ...variant,
      stock: overlay[variant.id] ?? variant.stock,
      stockQuantity: variant.trackStock ? (overlay[variant.id] ?? variant.stockQuantity) : variant.stockQuantity,
    })),
  }));
}

function withCategoryNames(
  products: CatalogProduct[],
  categories: { id: string; name: string }[],
) {
  const names = Object.fromEntries(categories.map((category) => [category.id, category.name]));
  return products.map((product) => ({
    ...product,
    categoryName: product.categoryName ?? names[product.categoryId] ?? product.brand,
  }));
}

const STOREFRONT_CACHE = { revalidate: 300, tags: ["storefront"] };

const PRIVATE_PAY_KEYS = ["momo_merchant_id", "bank_name", "bank_account"] as const;

async function readPrivatePaySettings() {
  const admin = createServiceClient();
  const found: Partial<Record<(typeof PRIVATE_PAY_KEYS)[number], string>> = {};
  if (!admin) return found;
  const { data } = await admin.from("store_private_settings").select("key, value").in("key", [...PRIVATE_PAY_KEYS]);
  for (const row of data ?? []) {
    const key = String(row.key) as (typeof PRIVATE_PAY_KEYS)[number];
    if (!PRIVATE_PAY_KEYS.includes(key)) continue;
    const value = String(row.value ?? "").trim();
    if (value) found[key] = value;
  }
  return found;
}

function settingText(value: unknown, fallback: string) {
  const text = String(value ?? "").trim();
  return text || fallback;
}

async function readStoreSettings(supabase: NonNullable<Awaited<ReturnType<typeof createUserSupabase>>> | NonNullable<ReturnType<typeof createServiceClient>>): Promise<StoreSettings> {
  const [{ data }, privatePay] = await Promise.all([
    supabase.from("store_settings").select("key, value"),
    readPrivatePaySettings(),
  ]);
  if (!data?.length && !privatePay.momo_merchant_id && !privatePay.bank_name && !privatePay.bank_account) return DEMO_SETTINGS;
  const map = Object.fromEntries((data ?? []).map((row) => [row.key, row.value]));
  return {
    announcement: sharedDeliveryText(String(map.announcement ?? DEMO_SETTINGS.announcement)),
    contactEmail: String(map.contact_email ?? DEMO_SETTINGS.contactEmail),
    contactPhone: String(map.contact_phone ?? DEMO_SETTINGS.contactPhone),
    location: String(map.location ?? DEMO_SETTINGS.location).trim(),
    instagramUrl: String(map.instagram_url ?? DEMO_SETTINGS.instagramUrl),
    tiktokUrl: String(map.tiktok_url ?? DEMO_SETTINGS.tiktokUrl),
    snapchatHandle: String(map.snapchat_handle ?? DEMO_SETTINGS.snapchatHandle),
    momoNumber: settingText(map.momo_number, ""),
    momoMerchantId: privatePay.momo_merchant_id || settingText(map.momo_merchant_id, ""),
    bankName: privatePay.bank_name || settingText(map.bank_name, ""),
    bankAccount: privatePay.bank_account || settingText(map.bank_account, ""),
    currencyCode: String(map.currency_code ?? "GHS"),
    shippingNote: String(map.shipping_note ?? DEMO_SETTINGS.shippingNote),
    returnsNote: String(map.returns_note ?? DEMO_SETTINGS.returnsNote),
    privacyNote: String(map.privacy_note ?? DEMO_SETTINGS.privacyNote),
    termsNote: String(map.terms_note ?? DEMO_SETTINGS.termsNote),
    aboutStory: String(map.about_story ?? DEMO_SETTINGS.aboutStory),
    deliveryPromise: sharedDeliveryText(String(map.delivery_promise ?? "").trim() || DELIVERY_PROMISE),
    authenticityNote: String(map.authenticity_note ?? "").trim() || AUTHENTICITY_NOTE,
    scentFamilies: scentFamilyNames(map.scent_families),
    brandOfTheMonth: String(map.brand_of_the_month ?? "").trim(),
    heroEyebrow: String(map.hero_eyebrow ?? "").trim() || HERO_DEFAULTS.eyebrow,
    heroHeadline: String(map.hero_headline ?? "").trim() || HERO_DEFAULTS.headline,
    heroSubline: String(map.hero_subline ?? "").trim(),
    heroPrimaryLabel: String(map.hero_primary_label ?? "").trim() || HERO_DEFAULTS.primaryLabel,
    heroSecondaryLabel: String(map.hero_secondary_label ?? "").trim() || HERO_DEFAULTS.secondaryLabel,
    heroImageUrl: safeHeroImage(String(map.hero_image_url ?? "")),
    heroImageAlt: String(map.hero_image_alt ?? "").trim() || HERO_DEFAULTS.imageAlt,
    deliveryMethods: (map.delivery_methods as StoreSettings["deliveryMethods"]) ?? DEMO_SETTINGS.deliveryMethods,
    deliveryFees: deliveryFeesFromSetting(map.delivery_fees),
    openingHours: String(map.opening_hours ?? "").trim(),
    authenticityCheck: String(map.authenticity_check ?? "").trim(),
  };
}

function scentFamilyNames(value: unknown) {
  const names = Array.isArray(value)
    ? value.map((item) => String(item).trim()).filter(Boolean)
    : typeof value === "string"
      ? value.split("\n").map((item) => item.trim()).filter(Boolean)
      : [];
  const source = names.length ? names : [...SCENT_FAMILIES];
  const seen = new Set<string>();
  return source.filter((name) => {
    const slug = scentSlug(name);
    if (!slug || seen.has(slug)) return false;
    seen.add(slug);
    return true;
  });
}

const cachedStoreSettings = unstable_cache(
  async () => {
    const supabase = createServiceClient();
    if (!supabase) return null;
    return readStoreSettings(supabase);
  },
  ["elf-settings"],
  STOREFRONT_CACHE,
);

async function loadStoreSettings(): Promise<StoreSettings> {
  if (!isSupabaseConfigured()) return DEMO_SETTINGS;
  const cached = await cachedStoreSettings();
  if (cached) return cached;
  const supabase = await createUserSupabase();
  if (!supabase) return DEMO_SETTINGS;
  return readStoreSettings(supabase);
}

/** Shop desk only. Includes the private payment fields. */
export async function getAdminStoreSettings(): Promise<StoreSettings> {
  return loadStoreSettings();
}

export async function getStoreSettings(): Promise<StoreSettings> {
  return omitPaySecrets(await loadStoreSettings());
}

export async function getFaqs() {
  if (!isSupabaseConfigured()) return DEMO_FAQS;
  const supabase = await createUserSupabase();
  if (!supabase) return DEMO_FAQS;
  const { data } = await supabase.from("faq_items").select("*").order("position");
  if (!data?.length) return DEMO_FAQS;
  return data.map((row) => ({
    id: row.id,
    question: row.question,
    answer: row.answer,
    requiresOwnerReview: row.requires_owner_review,
  }));
}

const cachedCollections = unstable_cache(
  async () => {
    const supabase = createServiceClient();
    if (!supabase) return null;
    const { data } = await supabase.from("collections").select("*").order("name");
    if (!data?.length) return null;
    return data.map((row) => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      description: row.description,
      imageUrl: row.image_url as string,
    }));
  },
  ["elf-collections"],
  STOREFRONT_CACHE,
);

export async function getCollections() {
  if (!isSupabaseConfigured()) return DEMO_COLLECTIONS;
  const cached = await cachedCollections();
  if (cached) return cached;
  const supabase = await createUserSupabase();
  if (!supabase) return DEMO_COLLECTIONS;
  const { data } = await supabase.from("collections").select("*").order("name");
  if (!data?.length) return DEMO_COLLECTIONS;
  return data.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    imageUrl: row.image_url,
  }));
}

const cachedCategories = unstable_cache(
  async () => {
    const supabase = createServiceClient();
    if (!supabase) return null;
    const { data } = await supabase.from("categories").select("*").order("name");
    if (!data?.length) return null;
    return data.map((row) => ({ id: row.id as string, slug: row.slug as string, name: row.name as string }));
  },
  ["elf-categories"],
  STOREFRONT_CACHE,
);

export async function getCategories() {
  if (!isSupabaseConfigured()) return DEMO_CATEGORIES;
  const cached = await cachedCategories();
  if (cached) return cached;
  const supabase = await createUserSupabase();
  if (!supabase) return DEMO_CATEGORIES;
  const { data } = await supabase.from("categories").select("*").order("name");
  if (!data?.length) return DEMO_CATEGORIES;
  return data.map((row) => ({ id: row.id, slug: row.slug, name: row.name }));
}

async function fetchCatalog(supabase: NonNullable<ReturnType<typeof createServiceClient>>): Promise<CatalogProduct[] | null> {
  const [{ data: products }, { data: variants }, { data: images }, { data: links }, { data: categories }, { data: approvedReviews }] = await Promise.all([
    supabase.from("products").select("*"),
    supabase.from("product_variants").select("*"),
    supabase.from("product_images").select("*"),
    supabase.from("collection_products").select("*"),
    supabase.from("categories").select("id, name"),
    supabase.from("reviews").select("product_id, rating").eq("status", "approved"),
  ]);
  if (!products?.length) return null;
  const ratingsByProduct = new Map<string, number[]>();
  for (const row of approvedReviews ?? []) {
    const ratings = ratingsByProduct.get(row.product_id) ?? [];
    ratings.push(Number(row.rating));
    ratingsByProduct.set(row.product_id, ratings);
  }

  return withCategoryNames(products.map((product) => ({
    id: product.id,
    slug: product.slug,
    name: product.name,
    description: product.description,
    brand: product.brand,
    concentration: product.concentration,
    categoryId: product.category_id,
    collectionIds: (links ?? [])
      .filter((link) => link.product_id === product.id)
      .map((link) => link.collection_id),
    audience: product.audience === "him" || product.audience === "her" || product.audience === "unisex" ? product.audience : null,
    scentFamilies: Array.isArray(product.scent_families) ? product.scent_families.map((item: string) => String(item)) : [],
    reviewAverage: averageRating(ratingsByProduct.get(product.id) ?? []),
    reviewCount: ratingsByProduct.get(product.id)?.length ?? 0,
    featured: product.featured,
    newArrival: Boolean(product.new_arrival),
    status: product.status,
    isDemonstration: product.is_demonstration,
    notes: {
      top: product.top_notes,
      heart: product.heart_notes,
      base: product.base_notes,
    },
    images: (images ?? [])
      .filter((image) => image.product_id === product.id)
      .sort((a, b) => a.position - b.position)
      .map((image) => ({
        id: image.id,
        url: image.url,
        alt: image.alt,
        position: image.position,
      })),
    variants: (variants ?? [])
      .filter((variant) => variant.product_id === product.id)
      .map((variant) => ({
        id: variant.id,
        sku: variant.sku,
        label: variant.label,
        sizeMl: variant.size_ml,
        visible: (variant as { visible?: boolean | null }).visible !== false,
        priceMinor: variant.price_minor,
        compareAtMinor: variant.compare_at_minor,
        costPriceMinor: variant.cost_price_minor == null ? null : Number(variant.cost_price_minor),
        stock: variant.stock,
        trackStock: Boolean(variant.track_stock),
        stockQuantity: Number(variant.stock_quantity ?? 0),
        lowStockThreshold: variant.low_stock_threshold == null ? null : Number(variant.low_stock_threshold),
      })),
    createdAt: product.created_at,
  })), categories ?? []);
}

const cachedCatalog = unstable_cache(
  async () => {
    const supabase = createServiceClient();
    if (!supabase) return null;
    return fetchCatalog(supabase);
  },
  ["elf-catalog"],
  STOREFRONT_CACHE,
);

const cachedNavFlags = unstable_cache(
  async () => {
    const [products, collections] = await Promise.all([cachedCatalog(), cachedCollections()]);
    const published = (products ?? []).filter((product) => product.status === "published");
    const giftId = collections?.find((collection) => collection.slug === "gift-and-discovery-sets")?.id;
    return {
      showSale: published.some(isDiscounted),
      showGifts: Boolean(giftId && published.some((product) => product.collectionIds.includes(giftId))),
      stockedSlugs: stockedCollections(collections ?? [], published).map((collection) => collection.slug),
    };
  },
  ["elf-nav-flags"],
  STOREFRONT_CACHE,
);

export async function getStorefrontNav() {
  if (!isSupabaseConfigured()) {
    const giftId = DEMO_COLLECTIONS.find((collection) => collection.slug === "gift-and-discovery-sets")?.id;
    return {
      showSale: DEMO_PRODUCTS.some(isDiscounted),
      showGifts: Boolean(giftId && DEMO_PRODUCTS.some((product) => product.collectionIds.includes(giftId))),
      stockedSlugs: stockedCollections(DEMO_COLLECTIONS, DEMO_PRODUCTS).map((collection) => collection.slug),
    };
  }
  return cachedNavFlags();
}

const loadAllProducts = cache(async (): Promise<CatalogProduct[]> => {
  if (!isSupabaseConfigured()) {
    const overlay = await demoStockOverlay();
    return withCategoryNames(applyStock(DEMO_PRODUCTS, overlay), DEMO_CATEGORIES);
  }
  const cached = await cachedCatalog();
  if (cached) return cached;
  const supabase = await createUserSupabase();
  if (!supabase) {
    const overlay = await demoStockOverlay();
    return withCategoryNames(applyStock(DEMO_PRODUCTS, overlay), DEMO_CATEGORIES);
  }
  return (await fetchCatalog(supabase as NonNullable<ReturnType<typeof createServiceClient>>)) ?? withCategoryNames(applyStock(DEMO_PRODUCTS, await demoStockOverlay()), DEMO_CATEGORIES);
});

export async function getPublishedProducts() {
  const all = await loadAllProducts();
  return all.filter((product) => product.status === "published").map(omitWholesaleCost);
}

export async function getAllProductsForAdmin() {
  return loadAllProducts();
}

export async function getProductBySlug(slug: string) {
  const products = await getPublishedProducts();
  return products.find((product) => product.slug === slug) ?? null;
}

export async function getProductById(id: string) {
  const products = await loadAllProducts();
  return products.find((product) => product.id === id) ?? null;
}

export async function getVariantById(variantId: string) {
  const products = await loadAllProducts();
  for (const product of products) {
    const variant = product.variants.find((item) => item.id === variantId);
    if (variant) return { product, variant };
  }
  return null;
}

export async function getFeaturedProducts() {
  return (await getPublishedProducts()).filter((product) => product.featured);
}

export async function getDiscountedProducts() {
  return (await getPublishedProducts()).filter(isDiscounted);
}

export async function getNewArrivals() {
  return homepageNewArrivals(await getPublishedProducts());
}

export async function getRelated(product: CatalogProduct) {
  return relatedProducts(product, await getPublishedProducts());
}

function oneParam(value: string | string[] | undefined) {
  const text = (Array.isArray(value) ? value[0] : value)?.trim();
  return text || undefined;
}

export async function queryShop(raw: Record<string, string | string[] | undefined>) {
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
  const filters: ShopFilters = parsed.success
    ? parsed.data
    : { sort: "featured", page: 1 };

  const [collections, products, categories, settings] = await Promise.all([
    getCollections(),
    getPublishedProducts(),
    getCategories(),
    getStoreSettings(),
  ]);
  const collection = collections.find(
    (item) => item.slug === filters.collection || item.id === filters.collection,
  );
  const scoped = { ...filters, collection: collection?.id ?? filters.collection };
  const priced = {
    ...scoped,
    min: filters.min != null ? filters.min * 100 : undefined,
    max: filters.max != null ? filters.max * 100 : undefined,
  };
  const browse = filterProducts(products, { ...priced, q: undefined });
  const filtered = filters.q ? filterProducts(products, priced) : browse;
  const families = settings.scentFamilies.map((name) => ({ slug: scentSlug(name), name }));
  return {
    filters,
    facets: shopFacets(products, priced, families),
    families,
    saleRunning: products.some(isDiscounted),
    collections: stockedCollections(collections, products),
    categories: stockedCategories(categories, products),
    browse,
    ...paginate(filtered, filters.page),
  };
}

export async function getCollectionBySlug(slug: string) {
  const collections = await getCollections();
  return collections.find((collection) => collection.slug === slug) ?? null;
}

export async function getCollectionProducts(slug: string) {
  const collection = await getCollectionBySlug(slug);
  if (!collection) return { collection: null, products: [] as CatalogProduct[] };
  const products = (await getPublishedProducts()).filter((product) =>
    product.collectionIds.includes(collection.id),
  );
  return { collection, products };
}
