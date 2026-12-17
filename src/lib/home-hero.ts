import { getHouseBrand } from "@/lib/catalog/brands";
import { DELIVERY_WINDOW } from "@/lib/shop-copy";
import { lowestPrice, primaryImage, shopVariants, takeUniqueBottles } from "@/lib/catalog/helpers";
import type { CatalogProduct } from "@/lib/catalog/types";
import { lowStockThreshold } from "@/lib/stock";

export function trustStrip(location: string) {
  const place = location.trim() || "Ells Luxe Annex, Pantang";
  return [
    { title: "Authentic bottles", detail: "Original fragrances from the brands' official distributors" },
    { title: "Delivery across Ghana", detail: DELIVERY_WINDOW },
    { title: "Simple payment", detail: "Secured payment using mobile money or card" },
    { title: "Visit us in Pantang", detail: `${place}. Pickup is free` },
  ];
}

export const HERO_DEFAULTS = {
  eyebrow: "Perfume boutique, Pantang",
  headline: "Your scent. *Your signature.*",
  primaryLabel: "Shop all perfumes",
  secondaryLabel: "Order on WhatsApp",
  imageUrl: "/images/hero-lineup.jpg",
  imageAlt: "Perfume bottles lined up on a marble table at dusk, with a lantern and an arched window",
  whatsappMessage: "Hello EllzLuxe, I would like help choosing a perfume.",
} as const;

const HERO_HOSTS = new Set(["images.ellzluxefragranz.com", "pub-dd93ddd68bcb4bd799ec28fdf7a2f9ed.r2.dev"]);

export function visibleHeadline(headline: string) {
  return headline.replaceAll("*", "").trim();
}

export function heroHeadlineParts(headline: string) {
  const source = headline.trim() || HERO_DEFAULTS.headline;
  const match = source.match(/^(.*?)\*([^*]+)\*(.*)$/);
  if (!match) return { before: visibleHeadline(source), gold: "", after: "" };
  return { before: match[1], gold: match[2].trim(), after: match[3] };
}

export function heroFieldProblem(input: { headline: string; subline: string; eyebrow: string; primaryLabel: string; secondaryLabel: string; imageAlt: string }) {
  if (visibleHeadline(input.headline).length > 80) return { focus: "heroHeadline", error: "The headline can be 80 characters at most." };
  if (input.subline.trim().length > 260) return { focus: "heroSubline", error: "The subline can be 260 characters at most." };
  if (input.eyebrow.trim().length > 80) return { focus: "heroEyebrow", error: "The eyebrow can be 80 characters at most." };
  if (input.primaryLabel.trim().length > 40) return { focus: "heroPrimaryLabel", error: "The shop button can be 40 characters at most." };
  if (input.secondaryLabel.trim().length > 40) return { focus: "heroSecondaryLabel", error: "The WhatsApp button can be 40 characters at most." };
  if (input.imageAlt.trim().length > 160) return { focus: "heroImageAlt", error: "The photo description can be 160 characters at most." };
  return null;
}

export function safeHeroImage(url: string) {
  const value = url.trim().replace(/^https:\/\/images\.ellzluxefragranz\.com(?=\/images\/)/, "");
  if (!value) return HERO_DEFAULTS.imageUrl;
  if (value.startsWith("/images/") && !value.includes("..")) return value;
  try {
    const parsed = new URL(value);
    const allowed = parsed.protocol === "https:" && (HERO_HOSTS.has(parsed.hostname) || parsed.hostname.endsWith(".supabase.co"));
    if (allowed) return value;
  } catch {
    return HERO_DEFAULTS.imageUrl;
  }
  return HERO_DEFAULTS.imageUrl;
}

export function topVisibleBrands(products: CatalogProduct[], limit = 5) {
  const counts = new Map<string, number>();
  for (const product of products) {
    if (product.status !== "published" || shopVariants(product).length === 0) continue;
    const name = product.brand.trim();
    if (!name) continue;
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([name]) => {
      const house = getHouseBrand(name);
      return {
        name: house?.name ?? name,
        href: house ? `/brands/${house.slug}` : `/shop?brand=${encodeURIComponent(name)}`,
      };
    });
}

export function heroSubline(brands: { name: string }[], custom: string) {
  const written = custom.trim();
  if (written) return written;
  const names = brands.slice(0, 4).map((brand) => brand.name);
  if (!names.length) {
    return "We specialize in 100% authentic Middle Eastern, Arabian, and niche perfumes sourced directly from official brand distributors. From deep oud to fresh citrus.";
  }
  return `We specialize in 100% authentic Middle Eastern, Arabian, and niche perfumes sourced directly from official brand distributors. From deep oud to fresh citrus—discover ${names.join(", ")}, and many more.`;
}

function newestFirst(a: CatalogProduct, b: CatalogProduct) {
  return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
}

function hasSizeAndPrice(product: CatalogProduct) {
  return shopVariants(product).some((variant) => variant.sizeMl != null && Number.isInteger(variant.priceMinor));
}

export function homeNewArrivals(products: CatalogProduct[], limit = 10) {
  const published = products.filter((product) => product.status === "published");
  const flagged = published.filter((product) => product.newArrival).sort(newestFirst);
  const fillers = published.filter(hasSizeAndPrice).sort(newestFirst);
  const seenIds = new Set<string>();
  const seenPictures = new Set<string>();
  const pictureOf = (product: CatalogProduct) => primaryImage(product)?.url;
  const first = takeUniqueBottles(flagged, seenIds, seenPictures, pictureOf, limit);
  if (first.length >= limit) return first;
  return [...first, ...takeUniqueBottles(fillers, seenIds, seenPictures, pictureOf, limit - first.length)];
}

export function featuredBottleOffer(product: CatalogProduct) {
  const variants = shopVariants(product);
  if (!variants.length) return null;
  const variant = variants.reduce((lowest, item) => (item.priceMinor < lowest.priceMinor ? item : lowest));
  if (!Number.isInteger(variant.priceMinor) || variant.priceMinor < 0) return null;
  const left =
    variant.trackStock && variant.stockQuantity > 0 && variant.stockQuantity <= lowStockThreshold(variant)
      ? variant.stockQuantity
      : null;
  return { priceMinor: lowestPrice(product), left };
}
