import { cache } from "react";
import { cookies } from "next/headers";
import { createServiceClient } from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "@/lib/env";
import { readJsonCookie, writeJsonCookie } from "@/lib/cookies/json-cookie";
import type { CartItem, CartState, ResolvedCart } from "@/lib/cart/types";
import { getVariantById, getStoreSettings } from "@/lib/catalog/queries";
import { bottleSizeLabel } from "@/lib/catalog/helpers";
import { lineTotalMinor } from "@/lib/money";
import { assertPurchasableQuantity } from "@/lib/inventory";
import { assertAvailableQuantity, CART_QUANTITY_CAP, isSoldOut, maxPurchasable } from "@/lib/stock";

const CART_ITEMS_COOKIE = "elf_cart";
const CART_ID_COOKIE = "elf_cart_id";

async function readCookieCart(): Promise<CartState> {
  return readJsonCookie<CartState>(CART_ITEMS_COOKIE, { items: [] });
}

async function writeCookieCart(state: CartState) {
  await writeJsonCookie(CART_ITEMS_COOKIE, state);
}

async function readCartId() {
  const store = await cookies();
  return store.get(CART_ID_COOKIE)?.value;
}

function cartIdCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 30,
  };
}

function cleanCartItems(items: CartItem[]): CartItem[] {
  return items.flatMap((item) => {
    const quantity = Number(item.quantity);
    if (!item.variantId || !Number.isInteger(quantity) || quantity < 1) return [];
    return [{ variantId: item.variantId, quantity: Math.min(quantity, CART_QUANTITY_CAP) }];
  });
}

export async function getCartItems(): Promise<CartItem[]> {
  if (isSupabaseAdminConfigured()) {
    const admin = createServiceClient();
    const cartId = await readCartId();
    if (admin && cartId) {
      const { data } = await admin
        .from("cart_items")
        .select("variant_id, quantity")
        .eq("cart_id", cartId);
      if (data) {
        return cleanCartItems(data.map((row) => ({ variantId: row.variant_id, quantity: row.quantity })));
      }
    }
  }
  return cleanCartItems((await readCookieCart()).items);
}

type VariantRow = {
  id: string;
  sku: string;
  label: string;
  size_ml: number | null;
  price_minor: number;
  visible: boolean | null;
  track_stock?: boolean | null;
  stock_quantity?: number | null;
  products:
    | {
        id: string;
        name: string;
        slug: string;
        status: string;
        product_images: { url: string; alt: string; position: number }[] | null;
      }
    | {
        id: string;
        name: string;
        slug: string;
        status: string;
        product_images: { url: string; alt: string; position: number }[] | null;
      }[]
    | null;
};

type Sellable = {
  product: { id: string; name: string; slug: string; status: string };
  variant: {
    id: string;
    sku: string;
    label: string;
    sizeMl: number | null;
    visible: boolean;
    priceMinor: number;
    trackStock: boolean;
    stockQuantity: number;
    lowStockThreshold: number | null;
  };
  image: { url: string; alt: string } | null;
};

function sellableFrom(row: VariantRow): Sellable | null {
  const product = Array.isArray(row.products) ? row.products[0] : row.products;
  if (!product) return null;
  const image = [...(product.product_images ?? [])].sort((a, b) => a.position - b.position)[0] ?? null;
  return {
    product: { id: product.id, name: product.name, slug: product.slug, status: product.status },
    variant: {
      id: row.id,
      sku: row.sku,
      label: row.label,
      sizeMl: row.size_ml,
      visible: row.visible !== false,
      priceMinor: Number(row.price_minor),
      trackStock: Boolean(row.track_stock),
      stockQuantity: Number(row.stock_quantity ?? 0),
      lowStockThreshold: null,
    },
    image,
  };
}

async function loadSellable(ids: string[]) {
  const unique = [...new Set(ids)].filter(Boolean);
  const found = new Map<string, Sellable>();
  if (!unique.length) return found;
  if (isSupabaseAdminConfigured()) {
    const admin = createServiceClient();
    if (admin) {
      const { data, error } = await admin
        .from("product_variants")
        .select("id, sku, label, size_ml, price_minor, visible, track_stock, stock_quantity, products(id, name, slug, status, product_images(url, alt, position))")
        .in("id", unique);
      if (!error) {
        for (const row of (data ?? []) as unknown as VariantRow[]) {
          const sellable = sellableFrom(row);
          if (sellable) found.set(row.id, sellable);
        }
        if (found.size === unique.length) return found;
      }
    }
  }
  for (const id of unique) {
    const match = await getVariantById(id);
    if (!match) continue;
    found.set(id, {
      product: { id: match.product.id, name: match.product.name, slug: match.product.slug, status: match.product.status },
      variant: {
        id: match.variant.id,
        sku: match.variant.sku,
        label: match.variant.label,
        sizeMl: match.variant.sizeMl,
        visible: match.variant.visible !== false,
        priceMinor: match.variant.priceMinor,
        trackStock: match.variant.trackStock,
        stockQuantity: match.variant.stockQuantity,
        lowStockThreshold: match.variant.lowStockThreshold ?? null,
      },
      image: match.product.images[0] ? { url: match.product.images[0].url, alt: match.product.images[0].alt } : null,
    });
  }
  return found;
}

function cartFrom(items: CartItem[], sellable: Map<string, Sellable>, currencyCode: string): ResolvedCart {
  const lines = [];
  for (const item of items) {
    const match = sellable.get(item.variantId);
    if (!match || match.product.status !== "published" || match.variant.visible === false) continue;
    lines.push({
      variantId: match.variant.id,
      quantity: item.quantity,
      sku: match.variant.sku,
      label: bottleSizeLabel(match.variant) || match.variant.label,
      productId: match.product.id,
      productName: match.product.name,
      productSlug: match.product.slug,
      imageUrl: match.image?.url ?? "/images/products/citrus.jpg",
      imageAlt: match.image?.alt ?? match.product.name,
      unitMinor: match.variant.priceMinor,
      lineMinor: lineTotalMinor(match.variant.priceMinor, item.quantity),
      stock: match.variant.trackStock ? match.variant.stockQuantity : maxPurchasable(match.variant),
      available: match.variant.trackStock ? match.variant.stockQuantity : null,
      maxQuantity: maxPurchasable(match.variant),
    });
  }
  return {
    lines,
    subtotalMinor: lines.reduce((sum, line) => sum + line.lineMinor, 0),
    currencyCode,
    itemCount: lines.reduce((sum, line) => sum + line.quantity, 0),
  };
}

export async function saveCartItems(items: CartItem[], previous: CartItem[] = []) {
  const next = items.filter((item) => item.quantity > 0);
  const cookieWrite = writeCookieCart({ items: next });
  if (!isSupabaseAdminConfigured()) {
    await cookieWrite;
    return;
  }
  const admin = createServiceClient();
  if (!admin) {
    await cookieWrite;
    return;
  }
  const existingId = await readCartId();
  if (!next.length) {
    await cookieWrite;
    if (existingId) {
      const { error } = await admin.from("cart_items").delete().eq("cart_id", existingId);
      if (error) throw new Error("Could not update the cart.");
    }
    return;
  }
  const cartId = existingId ?? crypto.randomUUID();
  if (!existingId) {
    const store = await cookies();
    try {
      store.set(CART_ID_COOKIE, cartId, cartIdCookieOptions());
    } catch {
      // Cookie writes are only allowed in Server Actions / Route Handlers.
    }
  }
  await Promise.all([cookieWrite, existingId ? Promise.resolve() : admin.from("carts").upsert({ id: cartId })]);
  const before = new Map(previous.map((item) => [item.variantId, item.quantity]));
  const changed = next.filter((item) => before.get(item.variantId) !== item.quantity);
  const removed = [...before.keys()].filter((id) => !next.some((item) => item.variantId === id));
  if (changed.length) {
    const { error } = await admin.from("cart_items").upsert(
      changed.map((item) => ({ cart_id: cartId, variant_id: item.variantId, quantity: item.quantity })),
      { onConflict: "cart_id,variant_id" },
    );
    if (error) throw new Error("Could not update the cart.");
  }
  if (removed.length) {
    const { error } = await admin.from("cart_items").delete().eq("cart_id", cartId).in("variant_id", removed);
    if (error) throw new Error("Could not update the cart.");
  }
}

export async function addItemToCart(variantId: string, quantity: number) {
  assertPurchasableQuantity(quantity);
  const knownIds = [...(await readCookieCart()).items.map((item) => item.variantId), variantId];
  const [items, sellable, settings] = await Promise.all([
    getCartItems(),
    loadSellable(knownIds),
    getStoreSettings(),
  ]);
  const match = sellable.get(variantId);
  if (!match || match.product.status !== "published" || match.variant.visible === false) {
    throw new Error("That size is not available.");
  }
  if (isSoldOut(match.variant)) {
    throw new Error(`${match.product.name} (${match.variant.label}) is out of stock.`);
  }
  const previous = items.map((item) => ({ ...item }));
  const existing = items.find((item) => item.variantId === variantId);
  const nextQty = (existing?.quantity ?? 0) + quantity;
  assertPurchasableQuantity(quantity);
  assertAvailableQuantity(match.variant, nextQty, match.product.name);
  if (existing) existing.quantity = nextQty;
  else items.push({ variantId, quantity: nextQty });
  await saveCartItems(items, previous);
  const missing = items.map((item) => item.variantId).filter((id) => !sellable.has(id));
  if (missing.length) {
    const rest = await loadSellable(missing);
    for (const [id, row] of rest) sellable.set(id, row);
  }
  return cartFrom(items, sellable, settings.currencyCode);
}

export async function updateCartQuantity(variantId: string, quantity: number) {
  const knownIds = [...(await readCookieCart()).items.map((item) => item.variantId), variantId];
  const [items, settings, prepared] = await Promise.all([
    getCartItems(),
    getStoreSettings(),
    loadSellable(knownIds),
  ]);
  const previous = items.map((item) => ({ ...item }));
  if (quantity === 0) {
    const next = items.filter((item) => item.variantId !== variantId);
    await saveCartItems(next, previous);
    const missing = next.map((item) => item.variantId).filter((id) => !prepared.has(id));
    if (missing.length) {
      const rest = await loadSellable(missing);
      for (const [id, row] of rest) prepared.set(id, row);
    }
    return cartFrom(next, prepared, settings.currencyCode);
  }
  const sellable = prepared;
  const match = sellable.get(variantId);
  if (!match || match.product.status !== "published" || match.variant.visible === false) {
    throw new Error("That size is not available.");
  }
  assertAvailableQuantity(match.variant, quantity, match.product.name);
  const existing = items.find((item) => item.variantId === variantId);
  if (!existing) items.push({ variantId, quantity });
  else existing.quantity = quantity;
  await saveCartItems(items, previous);
  const missing = items.map((item) => item.variantId).filter((id) => !sellable.has(id));
  if (missing.length) {
    const rest = await loadSellable(missing);
    for (const [id, row] of rest) sellable.set(id, row);
  }
  return cartFrom(items, sellable, settings.currencyCode);
}

export async function clearCart() {
  const previous = await getCartItems();
  await saveCartItems([], previous);
}

export const resolveCart = cache(async (): Promise<ResolvedCart> => {
  const [settings, items] = await Promise.all([getStoreSettings(), getCartItems()]);
  return cartFrom(items, await loadSellable(items.map((item) => item.variantId)), settings.currencyCode);
});
