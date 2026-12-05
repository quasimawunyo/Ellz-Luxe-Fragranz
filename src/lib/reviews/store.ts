import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { unstable_cache } from "next/cache";
import { createServiceClient } from "@/lib/supabase/admin";
import { averageRating } from "@/lib/reviews/text";

const REVIEW_DAYS = 60;

export function newReviewToken() {
  return randomBytes(24).toString("base64url");
}

export function hashReviewToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function countPendingReviews() {
  const admin = createServiceClient();
  if (!admin) return 0;
  const { count, error } = await admin.from("reviews").select("id", { count: "exact", head: true }).eq("status", "pending");
  if (error) return 0;
  return count ?? 0;
}

export async function approvedShopRating() {
  const admin = createServiceClient();
  if (!admin) return null;
  const { data, error } = await admin.from("reviews").select("product_id, rating").eq("status", "approved");
  if (error || !data?.length) return null;
  const ratings = data.map((row) => Number(row.rating)).filter((rating) => rating >= 1 && rating <= 5);
  const average = averageRating(ratings);
  if (average == null) return null;
  const counts = new Map<string, number>();
  for (const row of data) {
    const productId = String(row.product_id);
    counts.set(productId, (counts.get(productId) ?? 0) + 1);
  }
  const productId = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  if (!productId) return null;
  return { average, count: ratings.length, productId };
}

export async function approvedReviewStats() {
  const admin = createServiceClient();
  if (!admin) return new Map<string, { average: number; count: number }>();
  const { data, error } = await admin.from("reviews").select("product_id, rating").eq("status", "approved");
  const grouped = new Map<string, number[]>();
  if (error || !data) return new Map();
  for (const row of data) {
    const ratings = grouped.get(row.product_id) ?? [];
    ratings.push(Number(row.rating));
    grouped.set(row.product_id, ratings);
  }
  return new Map(
    [...grouped.entries()].flatMap(([productId, ratings]) => {
      const average = averageRating(ratings);
      return average == null ? [] : [[productId, { average, count: ratings.length }] as const];
    }),
  );
}

export type PublicReview = {
  id: string;
  rating: number;
  title: string;
  body: string;
  displayName: string;
  sizeLabel: string;
  reply: string;
  createdAt: string;
};

async function readApprovedReviews(productId: string): Promise<PublicReview[]> {
  const admin = createServiceClient();
  if (!admin) return [];
  const { data, error } = await admin
    .from("reviews")
    .select("id, rating, title, body, display_name, size_label, reply, created_at")
    .eq("product_id", productId)
    .eq("status", "approved")
    .order("created_at", { ascending: false });
  if (error || !data) return [];
  return data.map((row) => ({
    id: row.id,
    rating: Number(row.rating),
    title: String(row.title ?? ""),
    body: String(row.body ?? ""),
    displayName: String(row.display_name ?? ""),
    sizeLabel: String(row.size_label ?? ""),
    reply: String(row.reply ?? ""),
    createdAt: String(row.created_at),
  }));
}

const cachedApprovedReviews = unstable_cache(readApprovedReviews, ["elf-approved-reviews"], {
  revalidate: 60,
  tags: ["storefront"],
});

export function listApprovedReviews(productId: string) {
  return cachedApprovedReviews(productId);
}

export async function loadReviewInvite(token: string) {
  const admin = createServiceClient();
  if (!admin) return { state: "missing" as const };
  const { data, error } = await admin
    .from("review_invites")
    .select("id, product_id, customer_name, size_label, expires_at, used_at, products(name)")
    .eq("token_hash", hashReviewToken(token))
    .maybeSingle();
  if (error || !data) return { state: "missing" as const };
  if (data.used_at) return { state: "used" as const };
  if (new Date(data.expires_at).getTime() < Date.now()) return { state: "expired" as const };
  const product = Array.isArray(data.products) ? data.products[0] : data.products;
  return {
    state: "ready" as const,
    invite: {
      id: data.id,
      productId: data.product_id,
      productName: String(product?.name ?? "This bottle"),
      customerName: String(data.customer_name ?? ""),
      sizeLabel: String(data.size_label ?? ""),
    },
  };
}

export async function latestReviewRequest(orderId: string) {
  const admin = createServiceClient();
  if (!admin) return null;
  const { data, error } = await admin
    .from("review_invites")
    .select("requested_at")
    .eq("order_id", orderId)
    .order("requested_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error || !data) return null;
  return String(data.requested_at);
}

export async function createReviewLinks(
  order: { id: string; fullName: string; items: { productId: string | null; productName: string; variantLabel: string; variantId: string | null }[] },
  siteUrl: string,
) {
  const admin = createServiceClient();
  if (!admin) return { error: "Reviews are not ready yet." };
  await admin.from("review_invites").update({ expires_at: new Date().toISOString() }).eq("order_id", order.id).is("used_at", null);
  const byBottle = new Map<string, { productId: string; name: string; size: string; variantId: string | null }>();
  for (const item of order.items) {
    if (!item.productId) continue;
    const current = byBottle.get(item.productId);
    const size = item.variantLabel.trim();
    byBottle.set(item.productId, {
      productId: item.productId,
      name: item.productName,
      size: current?.size && size && !current.size.includes(size) ? `${current.size}, ${size}` : current?.size || size,
      variantId: item.variantId,
    });
  }
  if (!byBottle.size) return { error: "This order has no bottle to review." };
  const expires = new Date(Date.now() + REVIEW_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const links: string[] = [];
  for (const bottle of byBottle.values()) {
    const token = newReviewToken();
    const { error } = await admin.from("review_invites").insert({
      order_id: order.id,
      product_id: bottle.productId,
      variant_id: bottle.variantId,
      token_hash: hashReviewToken(token),
      customer_name: order.fullName,
      size_label: bottle.size,
      expires_at: expires,
    });
    if (error) return { error: "The review link could not be created." };
    links.push(`${siteUrl.replace(/\/$/, "")}/review/${token}`);
  }
  return { links };
}

export async function saveReview(input: {
  token: string;
  rating: number;
  title: string;
  body: string;
  displayName: string;
}) {
  const admin = createServiceClient();
  if (!admin) return { error: "Reviews are not ready yet." };
  const loaded = await loadReviewInvite(input.token);
  if (loaded.state === "used") return { error: "This review link has already been used." };
  if (loaded.state === "expired") return { error: "This review link has expired." };
  if (loaded.state !== "ready") return { error: "This review link is not valid." };
  const { data: invite } = await admin.from("review_invites").select("id, order_id, product_id, size_label").eq("id", loaded.invite.id).maybeSingle();
  if (!invite) return { error: "This review link is not valid." };
  const { error } = await admin.from("reviews").insert({
    invite_id: invite.id,
    product_id: invite.product_id,
    order_id: invite.order_id,
    rating: input.rating,
    title: input.title || null,
    body: input.body,
    display_name: input.displayName,
    size_label: invite.size_label,
    status: "pending",
  });
  if (error) return { error: "We could not save the review. Please try again." };
  await admin.from("review_invites").update({ used_at: new Date().toISOString() }).eq("id", invite.id);
  return { ok: true as const };
}
