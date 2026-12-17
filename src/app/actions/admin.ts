"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createServiceClient } from "@/lib/supabase/admin";
import { env, isSupabaseAdminConfigured } from "@/lib/env";
import { categoryDeleteError, categoryProductCounts } from "@/lib/catalog/helpers";
import { generateProductDescription, publishingNeedsDescription, resolveProductDescription, type ProductDescriptionInput } from "@/lib/catalog/describe";
import { productInputSchema } from "@/lib/validations";
import { parseSizeRows } from "@/lib/catalog/save-sizes";
import { recordStaffActivity } from "@/lib/admin/activity";
import { formatMoney, minorFromCedisInput } from "@/lib/money";
import { heroFieldProblem, safeHeroImage } from "@/lib/home-hero";
import { isR2Configured, uploadProductPhoto, uploadSitePhoto } from "@/lib/storage/r2";
import { reencodePhoto } from "@/lib/storage/prepare";
import { safeHttpsUrl, safeSnapchatHandle } from "@/lib/security/urls";
import type { DeliveryMethod } from "@/lib/catalog/types";
import { parseDeliveryFeeLines } from "@/lib/delivery/fees";

function shopPhotoUrl(url: string) {
  if (safeHeroImage(url) === url) return true;
  if (!env.r2PublicBaseUrl) return false;
  try {
    const image = new URL(url);
    const stored = new URL(env.r2PublicBaseUrl);
    return image.protocol === "https:" && image.host === stored.host;
  } catch {
    return false;
  }
}

function needDb() {
  if (!isSupabaseAdminConfigured()) {
    throw new Error("Saving is not set up yet. Ask the person who built the shop.");
  }
  const admin = createServiceClient();
  if (!admin) throw new Error("Admin client unavailable.");
  return admin;
}

function categorySlug(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export async function saveCategoryAction(_prev: { error?: string; ok?: boolean } | null, formData: FormData) {
  await requireAdmin();
  const admin = needDb();
  const name = String(formData.get("name") ?? "").trim();
  const typedSlug = String(formData.get("slug") ?? "").trim();
  const slug = typedSlug || categorySlug(name);
  if (name.length < 2) return { error: "Enter a category name." };
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return { error: "Use letters, numbers, and hyphens for the slug." };
  const existingId = String(formData.get("id") ?? "").trim();
  const id = existingId || slug;
  const { data: slugOwner } = await admin.from("categories").select("id").eq("slug", slug).maybeSingle();
  if (slugOwner && slugOwner.id !== id) return { error: "That slug is already used." };
  const { error } = await admin.from("categories").upsert({ id, name, slug });
  if (error) return { error: "The category could not be saved." };
  updateTag("storefront");
  revalidatePath("/admin/categories");
  revalidatePath("/shop");
  return { ok: true as const };
}

export async function deleteCategoryAction(_prev: { error?: string; ok?: boolean } | null, formData: FormData) {
  await requireAdmin();
  const admin = needDb();
  const id = String(formData.get("id") ?? "");
  const { data: held, error: heldError } = await admin.from("products").select("id, status, category_id").eq("category_id", id);
  if (heldError) return { error: "The category could not be deleted." };
  const heldCounts = categoryProductCounts(
    (held ?? []).map((row) => ({ id: String(row.id), categoryId: String(row.category_id ?? id), status: String(row.status ?? "") })),
  );
  const blocked = categoryDeleteError(heldCounts.onShop.get(id) ?? 0, heldCounts.hidden.get(id) ?? 0);
  if (blocked) return { error: blocked };
  const { error } = await admin.from("categories").delete().eq("id", id);
  if (error) return { error: "The category could not be deleted." };
  updateTag("storefront");
  revalidatePath("/admin/categories");
  revalidatePath("/shop");
  return { ok: true as const };
}

export async function saveSettingsAction(_prev: { error?: string; ok?: boolean; message?: string } | null, formData: FormData) {
  const auth = await requireAdmin();
  const heroInput = {
    headline: String(formData.get("heroHeadline") ?? ""),
    subline: String(formData.get("heroSubline") ?? ""),
    eyebrow: String(formData.get("heroEyebrow") ?? ""),
    primaryLabel: String(formData.get("heroPrimaryLabel") ?? ""),
    secondaryLabel: String(formData.get("heroSecondaryLabel") ?? ""),
    imageAlt: String(formData.get("heroImageAlt") ?? ""),
  };
  const heroProblem = heroFieldProblem(heroInput);
  if (heroProblem) return { error: heroProblem.error, focus: heroProblem.focus };
  let heroImageUrl = String(formData.get("heroImageUrl") ?? "").trim();
  const heroFile = formData.get("heroImageFile");
  if (heroFile instanceof File && heroFile.size > 0) {
    if (heroFile.size > 5_000_000) return { error: "The hero photo must be under 5 MB.", focus: "heroImageFile" };
    if (!isR2Configured()) return { error: "Photo storage is not ready. Paste an image address instead.", focus: "heroImageUrl" };
    try {
      const body = await reencodePhoto(new Uint8Array(await heroFile.arrayBuffer()), 5_000_000);
      heroImageUrl = await uploadSitePhoto({ name: "hero", body, contentType: "image/webp" });
    } catch {
      return { error: "Use a JPEG, PNG, WebP, or AVIF photo.", focus: "heroImageFile" };
    }
  }
  if (heroImageUrl && safeHeroImage(heroImageUrl) !== heroImageUrl) {
    return { error: "Use a photo already on this shop, or upload one.", focus: "heroImageUrl" };
  }
  const admin = needDb();
  const privatePayKeys = new Set(["momo_merchant_id", "bank_name", "bank_account"]);
  const [current, privateCurrent] = await Promise.all([
    admin.from("store_settings").select("key, value"),
    admin.from("store_private_settings").select("key, value"),
  ]);
  const before = new Map((current.data ?? []).map((row) => [String(row.key), JSON.stringify(row.value ?? "")]));
  for (const row of privateCurrent.data ?? []) {
    before.set(String(row.key), JSON.stringify(String(row.value ?? "")));
  }
  const instagram = String(formData.get("instagramUrl") ?? "").trim();
  const tiktok = String(formData.get("tiktokUrl") ?? "").trim();
  const snapchat = String(formData.get("snapchatHandle") ?? "").trim();
  if (instagram && !safeHttpsUrl(instagram)) return { error: "Instagram needs an https link.", focus: "instagramUrl" };
  if (tiktok && !safeHttpsUrl(tiktok)) return { error: "TikTok needs an https link.", focus: "tiktokUrl" };
  if (snapchat && !safeSnapchatHandle(snapchat)) return { error: "Enter the Snapchat name only, without a link.", focus: "snapchatHandle" };
  const entries = [
    ["announcement", formData.get("announcement")],
    ["contact_email", formData.get("contactEmail")],
    ["contact_phone", formData.get("contactPhone")],
    ["instagram_url", instagram],
    ["location", formData.get("location")],
    ["tiktok_url", tiktok],
    ["snapchat_handle", snapchat],
    ["momo_number", formData.get("momoNumber")],
    ["momo_merchant_id", formData.get("momoMerchantId")],
    ["bank_name", formData.get("bankName")],
    ["bank_account", formData.get("bankAccount")],
    ["about_story", formData.get("aboutStory")],
    ["shipping_note", formData.get("shippingNote")],
    ["returns_note", formData.get("returnsNote")],
    ["privacy_note", formData.get("privacyNote")],
    ["terms_note", formData.get("termsNote")],
    ["delivery_promise", formData.get("deliveryPromise")],
    ["authenticity_note", formData.get("authenticityNote")],
    ["brand_of_the_month", formData.get("brandOfTheMonth")],
    ["hero_eyebrow", heroInput.eyebrow],
    ["hero_headline", heroInput.headline],
    ["hero_subline", heroInput.subline],
    ["hero_primary_label", heroInput.primaryLabel],
    ["hero_secondary_label", heroInput.secondaryLabel],
    ["hero_image_url", heroImageUrl],
    ["hero_image_alt", heroInput.imageAlt],
  ] as const;
  const scentFamilies = String(formData.get("scentFamilies") ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  for (const [key, value] of entries) {
    const text = String(value ?? "");
    if (privatePayKeys.has(key)) {
      const saved = await admin.from("store_private_settings").upsert({ key, value: text });
      if (saved.error) await admin.from("store_settings").upsert({ key, value: text });
      continue;
    }
    await admin.from("store_settings").upsert({ key, value: text });
  }
  const deliveryMethods: DeliveryMethod[] = [
    {
      id: "accra",
      label: "Greater Accra delivery",
      amountMinor: 0,
      description:
        String(formData.get("deliveryAccraNote") ?? "").trim() ||
        "Fee depends on your locality. We quote it on WhatsApp after you place the order.",
    },
    {
      id: "national",
      label: "Rest of Ghana",
      amountMinor: 0,
      description:
        String(formData.get("deliveryNationalNote") ?? "").trim() ||
        "Fee depends on your town. We quote it on WhatsApp after you place the order.",
    },
    {
      id: "pickup",
      label: "Pickup at Ells Luxe Annex",
      amountMinor: 0,
      description: String(formData.get("deliveryPickupNote") ?? "").trim() || "Collect your order at Ells Luxe Annex.",
    },
  ];
  const deliveryFees = parseDeliveryFeeLines(String(formData.get("deliveryFees") ?? ""));
  if (deliveryFees.error) return { error: deliveryFees.error, focus: "deliveryFees" };
  await admin.from("store_settings").upsert({ key: "scent_families", value: scentFamilies });
  await admin.from("store_settings").upsert({ key: "delivery_methods", value: deliveryMethods });
  await admin.from("store_settings").upsert({ key: "delivery_fees", value: deliveryFees.fees });
  await admin.from("store_settings").upsert({ key: "opening_hours", value: String(formData.get("openingHours") ?? "").trim() });
  await admin.from("store_settings").upsert({ key: "authenticity_check", value: String(formData.get("authenticityCheck") ?? "").trim() });
  const hidden = new Set(["contact_phone", "momo_number", "momo_merchant_id", "bank_account"]);
  const changed = entries
    .filter(([key, value]) => before.get(key) !== JSON.stringify(String(value ?? "")))
    .map(([key]) => (hidden.has(key) ? `${key.replaceAll("_", " ")} changed` : key.replaceAll("_", " ")));
  if (changed.length) {
    await recordStaffActivity({
      actorId: auth.user.id,
      actorEmail: auth.email,
      action: "settings",
      targetId: "store",
      after: changed.join(", "),
    });
  }
  updateTag("storefront");
  revalidatePath("/");
  revalidatePath("/checkout");
  revalidatePath("/faq");
  revalidatePath("/legal/privacy");
  revalidatePath("/legal/terms");
  revalidatePath("/legal/shipping");
  revalidatePath("/legal/returns");
  revalidatePath("/authenticity");
  revalidatePath("/about");
  revalidatePath("/cart");
  revalidatePath("/admin/settings");
  return { ok: true as const, message: "Settings saved." };
}

const ADJUST_REASONS = ["restock", "correction", "damaged", "returned"] as const;

function stockErrorMessage(error: { message: string }) {
  if (/insufficient_stock/i.test(error.message)) return "That would take this bottle below zero.";
  if (/stock_quantity_locked/i.test(error.message)) return "Stock can only change through an adjustment.";
  return error.message;
}

function notesFromField(value: FormDataEntryValue | null) {
  return String(value ?? "")
    .split(",")
    .map((note) => note.trim())
    .filter(Boolean);
}

function sizesFromField(raw: string) {
  try {
    const rows = JSON.parse(raw) as Array<{ sizeMl?: string }>;
    if (!Array.isArray(rows)) return [];
    return rows
      .map((row) => Number(String(row.sizeMl ?? "").trim()))
      .filter((size) => Number.isInteger(size) && size > 0);
  } catch {
    return [];
  }
}

function descriptionInputFromForm(formData: FormData): ProductDescriptionInput {
  const audience = String(formData.get("audience") ?? "");
  return {
    brand: String(formData.get("brand") ?? ""),
    name: String(formData.get("name") ?? ""),
    slug: String(formData.get("slug") ?? ""),
    concentration: String(formData.get("concentration") ?? ""),
    audience: audience === "him" || audience === "her" || audience === "unisex" ? audience : null,
    notes: {
      top: notesFromField(formData.get("topNotes")),
      heart: notesFromField(formData.get("heartNotes")),
      base: notesFromField(formData.get("baseNotes")),
    },
    scentFamilies: formData
      .getAll("scentFamilies")
      .map((value) => String(value))
      .filter((value) => /^[a-z0-9-]+$/.test(value)),
    sizesMl: sizesFromField(String(formData.get("sizesJson") ?? "")),
  };
}

export async function writeProductDescriptionAction(formData: FormData) {
  await requireAdmin();
  const input = descriptionInputFromForm(formData);
  if (!input.brand.trim() || !input.name.trim()) return { error: "Enter the brand and the name first." };
  return { text: generateProductDescription(input) };
}

export async function saveProductAction(_prev: { error?: string; ok?: boolean; message?: string; id?: string } | null, formData: FormData) {
  const auth = await requireAdmin();
  const admin = needDb();
  const parsed = productInputSchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug"),
    description: String(formData.get("description") ?? ""),
    brand: formData.get("brand"),
    concentration: formData.get("concentration") || undefined,
    categoryId: formData.get("categoryId"),
    featured: formData.get("featured") === "on",
    newArrival: formData.get("newArrival") === "on",
    status: formData.get("status"),
    topNotes: String(formData.get("topNotes") ?? ""),
    heartNotes: String(formData.get("heartNotes") ?? ""),
    baseNotes: String(formData.get("baseNotes") ?? ""),
    audience: String(formData.get("audience") ?? "") || undefined,
    isDemonstration: formData.get("isDemonstration") === "on",
    imageUrl: String(formData.get("imageUrl") ?? "").trim() || undefined,
    imageAlt: String(formData.get("imageAlt") ?? "").trim() || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const existingId = String(formData.get("id") || "").trim();
  const creating = !existingId;
  const id = creating ? parsed.data.slug : existingId;
  const descriptionInput = descriptionInputFromForm(formData);
  let description = parsed.data.description;
  if (!creating) {
    const { data: existingProduct } = await admin.from("products").select("status").eq("id", id).maybeSingle();
    if (publishingNeedsDescription(existingProduct?.status ?? null, parsed.data.status, description)) {
      description = generateProductDescription(descriptionInput);
    }
  }
  description = resolveProductDescription(description, descriptionInput);
  const { data: beforeVariants } = await admin
    .from("product_variants")
    .select("label, price_minor")
    .eq("product_id", id);
  const { error } = await admin.from("products").upsert({
    id,
    name: parsed.data.name,
    slug: parsed.data.slug,
    description,
    brand: parsed.data.brand,
    concentration: parsed.data.concentration ?? null,
    category_id: parsed.data.categoryId,
    featured: parsed.data.featured,
    new_arrival: parsed.data.newArrival,
    status: parsed.data.status,
    is_demonstration: parsed.data.isDemonstration,
    top_notes: parsed.data.topNotes?.split(",").map((n) => n.trim()).filter(Boolean) ?? [],
    heart_notes: parsed.data.heartNotes?.split(",").map((n) => n.trim()).filter(Boolean) ?? [],
    base_notes: parsed.data.baseNotes?.split(",").map((n) => n.trim()).filter(Boolean) ?? [],
    audience: parsed.data.audience ?? null,
    scent_families: formData.getAll("scentFamilies").map((value) => String(value)).filter((value) => /^[a-z0-9-]+$/.test(value)),
  });
  if (error) return { error: error.message };

  const parsedSizes = parseSizeRows(String(formData.get("sizesJson") ?? ""), parsed.data.name, formData.get("confirmLowPrice") === "yes");
  if ("error" in parsedSizes) return { error: parsedSizes.error };
  const { data: existingVariants } = await admin.from("product_variants").select("id").eq("product_id", id);
  const existingIds = (existingVariants ?? []).map((row) => row.id);
  const kept = new Set(parsedSizes.sizes.map((size) => size.id).filter(Boolean));
  const removed = existingIds.filter((variantId) => !kept.has(variantId));
  if (removed.length) {
    const { data: ordered } = await admin.from("order_items").select("variant_id").in("variant_id", removed);
    if (ordered?.length) return { error: "This size has been ordered. Hide it instead of removing it." };
    const { error: deleteError } = await admin.from("product_variants").delete().in("id", removed);
    if (deleteError) return { error: deleteError.message };
  }
  for (const size of parsedSizes.sizes) {
    const variantId = size.id || crypto.randomUUID();
    const { data: skuOwner } = await admin.from("product_variants").select("id").eq("sku", size.sku).maybeSingle();
    if (skuOwner && skuOwner.id !== variantId) return { error: "This SKU is already used." };
    const { data: currentStock } = await admin.from("product_variants").select("stock, stock_quantity, track_stock").eq("id", variantId).maybeSingle();
    const { error: variantError } = await admin.from("product_variants").upsert({
      id: variantId,
      product_id: id,
      sku: size.sku,
      label: size.label,
      size_ml: size.sizeMl,
      price_minor: size.priceMinor,
      compare_at_minor: size.compareAtMinor,
      cost_price_minor: size.costMinor,
      low_stock_threshold: size.lowStockThreshold,
      visible: size.visible,
      stock: Number(currentStock?.stock ?? 0),
    });
    if (variantError) return { error: variantError.message };
    const currentQuantity = Number(currentStock?.stock_quantity ?? 0);
    if (size.stockQuantity !== currentQuantity) {
      const opening = size.trackStock && !currentStock?.track_stock;
      const { error: stockError } = await admin.rpc("adjust_stock", {
        p_variant_id: variantId,
        p_change: size.stockQuantity - currentQuantity,
        p_reason: opening ? "opening_stock" : "correction",
        p_order_id: null,
        p_note: opening ? "Opening stock" : "Product edit",
        p_created_by: auth.user.id,
      });
      if (stockError) return { error: stockErrorMessage(stockError) };
    }
    const { error: trackError } = await admin.from("product_variants").update({ track_stock: size.trackStock }).eq("id", variantId);
    if (trackError) return { error: trackError.message };
  }

  let imageUrl = parsed.data.imageUrl;
  const file = formData.get("imageFile");
  if (file instanceof File && file.size > 0) {
    if (file.size > 2_000_000) return { error: "Product photos must be 2 MB or smaller." };
    let body: Uint8Array;
    try {
      body = await reencodePhoto(new Uint8Array(await file.arrayBuffer()), 2_000_000);
    } catch {
      return { error: "Use a JPEG, PNG, WebP, or AVIF photo." };
    }
    if (isR2Configured()) {
      try {
        imageUrl = await uploadProductPhoto({
          productId: id,
          body,
          contentType: "image/webp",
        });
      } catch (error) {
        return { error: error instanceof Error ? error.message : "The photo could not be saved." };
      }
    } else {
      const path = `${id}/${crypto.randomUUID()}.webp`;
      const upload = await admin.storage.from("product-images").upload(path, body, {
        contentType: "image/webp",
        upsert: true,
      });
      if (upload.error) return { error: upload.error.message };
      imageUrl = admin.storage.from("product-images").getPublicUrl(path).data.publicUrl;
    }
  }
  if (imageUrl && !shopPhotoUrl(imageUrl)) {
    return { error: "Use a photo already on this shop, or upload one." };
  }
  if (imageUrl) {
    const imageId = String(formData.get("imageId") || `img-${id}`);
    await admin.from("product_images").upsert({
      id: imageId,
      product_id: id,
      url: imageUrl,
      alt: parsed.data.imageAlt || parsed.data.name,
      position: 0,
    });
  }

  const beforeText = (beforeVariants ?? []).map((variant) => `${variant.label} ${formatMoney(Number(variant.price_minor))}`).join("; ");
  const afterText = parsedSizes.sizes.map((size) => `${size.label} ${formatMoney(size.priceMinor)}`).join("; ");
  if (beforeText !== afterText) {
    await recordStaffActivity({
      actorId: auth.user.id,
      actorEmail: auth.email,
      action: "sizes",
      targetId: id,
      before: beforeText,
      after: afterText,
    });
  }
  updateTag("storefront");
  revalidatePath("/admin/products");
  revalidatePath("/shop");
  revalidatePath(`/product/${parsed.data.slug}`);
  revalidatePath("/");
  const photoMissing = !imageUrl;
  const message = photoMissing
    ? "Product saved. Add a photo before this bottle goes on the shop."
    : "Product saved.";
  if (creating) redirect(`/admin/products/${id}${photoMissing ? "?notice=photo" : ""}`);
  return { ok: true as const, message, id };
}

export async function adjustStockAction(_prev: { error?: string; ok?: boolean; message?: string } | null, formData: FormData) {
  const auth = await requireAdmin();
  const admin = needDb();
  const variantId = String(formData.get("variantId") ?? "");
  const amount = Number(formData.get("amount"));
  const direction = String(formData.get("direction") ?? "add");
  const reason = String(formData.get("reason") ?? "");
  const note = String(formData.get("note") ?? "").trim() || null;
  if (!variantId) return { error: "Choose a size." };
  if (!Number.isInteger(amount) || amount < 1) return { error: "Enter a whole number of bottles." };
  if (!ADJUST_REASONS.includes(reason as (typeof ADJUST_REASONS)[number])) return { error: "Choose a reason." };
  const { data: beforeStock } = await admin.from("product_variants").select("stock_quantity").eq("id", variantId).maybeSingle();
  const change = direction === "remove" ? -amount : amount;
  const { error } = await admin.rpc("adjust_stock", {
    p_variant_id: variantId,
    p_change: change,
    p_reason: reason,
    p_order_id: null,
    p_note: note,
    p_created_by: auth.user.id,
  });
  if (error) return { error: stockErrorMessage(error) };
  const beforeQuantity = Number(beforeStock?.stock_quantity ?? 0);
  await recordStaffActivity({
    actorId: auth.user.id,
    actorEmail: auth.email,
    action: "stock",
    targetId: variantId,
    before: String(beforeQuantity),
    after: String(beforeQuantity + change),
  });
  updateTag("storefront");
  revalidatePath("/admin");
  revalidatePath("/admin/products");
  revalidatePath(`/admin/products/stock/${variantId}`);
  return { ok: true as const, message: "Stock updated." };
}

export async function startTrackingAction(_prev: { error?: string; ok?: boolean; message?: string } | null, formData: FormData) {
  const auth = await requireAdmin();
  const admin = needDb();
  const only = String(formData.get("only") ?? "");
  const ids = (only ? [only] : formData.getAll("variantId").map(String)).filter(Boolean);
  if (!ids.length) return { error: "Choose a size." };
  let started = 0;
  for (const id of ids) {
    const raw = formData.get(`quantity-${id}`) ?? formData.get("quantity");
    const desired = Number(raw);
    if (!Number.isInteger(desired) || desired < 0) return { error: "Enter a quantity of zero or more for every size." };
    const { data: row, error: readError } = await admin
      .from("product_variants")
      .select("stock_quantity, track_stock")
      .eq("id", id)
      .maybeSingle();
    if (readError || !row) return { error: "That size was not found." };
    if (row.track_stock) continue;
    const current = Number(row.stock_quantity ?? 0);
    if (desired !== current) {
      const { error } = await admin.rpc("adjust_stock", {
        p_variant_id: id,
        p_change: desired - current,
        p_reason: "opening_stock",
        p_order_id: null,
        p_note: "Opening stock",
        p_created_by: auth.user.id,
      });
      if (error) return { error: stockErrorMessage(error) };
    }
    const { error: trackError } = await admin.from("product_variants").update({ track_stock: true }).eq("id", id);
    if (trackError) return { error: trackError.message };
    await recordStaffActivity({
      actorId: auth.user.id,
      actorEmail: auth.email,
      action: "stock",
      targetId: id,
      before: "not tracked",
      after: String(desired),
    });
    started += 1;
  }
  updateTag("storefront");
  revalidatePath("/admin");
  revalidatePath("/admin/products");
  revalidatePath("/admin/products/opening");
  return {
    ok: true as const,
    message: started
      ? `Tracking started for ${started} ${started === 1 ? "size" : "sizes"}.`
      : "Those sizes are already tracked.",
  };
}

export async function setSalePricesAction(_prev: { error?: string; ok?: boolean } | null, formData: FormData) {
  const auth = await requireAdmin();
  const admin = needDb();
  const ids = formData.getAll("variantId").map(String);
  let changed = 0;
  for (const id of ids) {
    const clear = formData.get(`clear:${id}`) === "on";
    const text = String(formData.get(`compare:${id}`) ?? "").trim();
    const { data: variant } = await admin.from("product_variants").select("price_minor").eq("id", id).maybeSingle();
    if (!variant) return { error: "That size is no longer on the shop." };
    if (clear || !text) {
      const { error } = await admin.from("product_variants").update({ compare_at_minor: null }).eq("id", id);
      if (error) return { error: "The sale price could not be saved." };
      changed += 1;
      continue;
    }
    const compareAt = minorFromCedisInput(text);
    if (compareAt == null) return { error: "Enter the compare-at price in Ghana cedis, or leave it empty." };
    if (compareAt <= variant.price_minor) return { error: "The compare-at price must be higher than the price." };
    const { error } = await admin.from("product_variants").update({ compare_at_minor: compareAt }).eq("id", id);
    if (error) return { error: "The sale price could not be saved." };
    changed += 1;
  }
  if (changed) {
    await recordStaffActivity({
      actorId: auth.user.id,
      actorEmail: auth.email,
      action: "price",
      targetId: "sale",
      after: `${changed} compare-at ${changed === 1 ? "price" : "prices"}`,
    });
  }
  updateTag("storefront");
  revalidatePath("/admin/discounts");
  revalidatePath("/sale");
  return { ok: true as const };
}
