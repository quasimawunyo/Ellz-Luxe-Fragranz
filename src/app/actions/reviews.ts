"use server";

import { revalidatePath, updateTag } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { recordStaffActivity } from "@/lib/admin/activity";
import { requireAdmin } from "@/lib/auth/require-admin";
import { env } from "@/lib/env";
import { rateLimit } from "@/lib/rate-limit";
import { reviewTextProblem } from "@/lib/reviews/text";
import { createReviewLinks, latestReviewRequest, saveReview } from "@/lib/reviews/store";
import { getOrderById } from "@/lib/orders/store";
import { createServiceClient } from "@/lib/supabase/admin";
import { whatsappHref } from "@/lib/whatsapp";

const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1, "Choose a star rating.").max(5, "Choose a star rating."),
  title: z.string().trim().max(80, "Keep the title under 80 characters."),
  body: z.string().trim().min(10, "Write at least 10 characters.").max(1000, "Keep the review under 1000 characters."),
  displayName: z.string().trim().min(1, "Enter the name to show.").max(80, "Keep the name shorter."),
});

export async function requestReviewLinks(orderId: string, again: boolean) {
  const auth = await requireAdmin();
  const order = await getOrderById(orderId);
  if (!order) return { error: "That order was not found." };
  if (order.isTest) return { error: "Test orders are not asked for a review." };
  if (order.fulfillmentStatus !== "collected" && order.fulfillmentStatus !== "delivered") {
    return { error: "Ask after the order is collected or delivered." };
  }
  const askedAt = await latestReviewRequest(order.id);
  if (askedAt && !again) {
    return { already: true as const, askedAt };
  }
  const created = await createReviewLinks(order, env.siteUrl);
  if ("error" in created) return created;
  const message = `Thank you for buying from EllzLuxe Fragranz. Would you share a quick review? ${created.links.join(" ")}`;
  const href = whatsappHref(order.phone, message);
  if (!href) return { error: "This order has no WhatsApp number." };
  await recordStaffActivity({
    actorId: auth.user.id,
    actorEmail: auth.email,
    action: "review_request",
    targetId: order.orderNumber,
    after: `${created.links.length} review link${created.links.length === 1 ? "" : "s"}`,
  });
  return { href };
}

export async function submitReviewAction(_prev: { error?: string; ok?: boolean } | null, formData: FormData) {
  if (String(formData.get("company_website") ?? "").trim()) return { ok: true as const };
  const hdrs = await headers();
  const ip = hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() || "anon";
  if (!rateLimit(`review:${ip}`, 5, 60 * 60 * 1000).ok) return { error: "Please wait a little, then send the review again." };
  const opened = Number(formData.get("openedAt"));
  if (!opened || Date.now() - opened < 1500) return { error: "Please wait a moment, then send the review." };
  const parsed = reviewSchema.safeParse({
    rating: formData.get("rating"),
    title: String(formData.get("title") ?? ""),
    body: formData.get("body"),
    displayName: formData.get("displayName"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the review and try again." };
  const problem = [parsed.data.title, parsed.data.body, parsed.data.displayName].map(reviewTextProblem).find(Boolean);
  if (problem) return { error: problem };
  const saved = await saveReview({ token: String(formData.get("token") ?? ""), ...parsed.data });
  if ("error" in saved) return saved;
  return { ok: true as const };
}

export async function moderateReviewAction(formData: FormData) {
  const auth = await requireAdmin();
  const admin = createServiceClient();
  if (!admin) return;
  const id = String(formData.get("id") ?? "");
  const intent = String(formData.get("intent") ?? "");
  const { data: current } = await admin.from("reviews").select("id, status, product_id").eq("id", id).maybeSingle();
  if (!current) return;
  if (intent === "delete") {
    await admin.from("reviews").delete().eq("id", id);
  } else if (intent === "reply") {
    const reply = String(formData.get("reply") ?? "").trim().slice(0, 500);
    await admin.from("reviews").update({ reply: reply || null }).eq("id", id);
  } else if (intent === "approved" || intent === "hidden") {
    await admin.from("reviews").update({ status: intent }).eq("id", id);
    await recordStaffActivity({
      actorId: auth.user.id,
      actorEmail: auth.email,
      action: intent === "approved" ? "review_approve" : "review_hide",
      targetId: id,
      before: String(current.status),
      after: intent,
    });
  }
  updateTag("storefront");
  revalidatePath("/admin/reviews");
  revalidatePath("/admin");
  if (current.product_id) revalidatePath("/");
}
