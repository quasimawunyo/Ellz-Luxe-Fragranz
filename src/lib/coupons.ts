import { cookies } from "next/headers";
import { escapeIlike, type CouponRow } from "@/lib/coupon-code";
import { createServiceClient } from "@/lib/supabase/admin";

export const COUPON_COOKIE = "elf_coupon";

export type { CouponLine, CouponRow } from "@/lib/coupon-code";
export { couponDiscount } from "@/lib/coupon-code";

export async function readCouponCode() {
  const store = await cookies();
  return store.get(COUPON_COOKIE)?.value?.trim() ?? "";
}

export async function findCoupon(code: string): Promise<CouponRow | { missing: true } | null> {
  const admin = createServiceClient();
  if (!admin) return { missing: true };
  const needle = escapeIlike(code.trim());
  if (!needle) return null;
  const { data, error } = await admin.from("coupons").select("*").ilike("code", needle).maybeSingle();
  if (error) {
    if (error.code === "42P01" || error.message.toLowerCase().includes("coupons")) return { missing: true };
    return null;
  }
  return data as CouponRow | null;
}

export async function pendingCouponHolds(code: string) {
  const admin = createServiceClient();
  if (!admin) return 0;
  const since = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
  const { count, error } = await admin
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("coupon_code", code)
    .eq("payment_status", "pending")
    .neq("order_status", "cancelled")
    .gte("created_at", since);
  if (error) return 0;
  return count ?? 0;
}

export async function countCouponUse(orderId: string) {
  const admin = createServiceClient();
  if (!admin) return;
  const { error } = await admin.rpc("redeem_coupon", { p_order_id: orderId });
  if (!error) return;
  console.error("Coupon use was not counted", error.message);
  await admin
    .from("orders")
    .update({ needs_attention: true, attention_note: "Coupon use was not counted" })
    .eq("id", orderId);
}

export async function restoreCouponUse(orderId: string) {
  const admin = createServiceClient();
  if (!admin) return { error: "Database is not ready." };
  const { data: redemption } = await admin.from("coupon_redemptions").select("id, coupon_id").eq("order_id", orderId).maybeSingle();
  if (!redemption) return { error: "This order has no coupon use to restore." };
  const { data: coupon } = await admin.from("coupons").select("uses_count").eq("id", redemption.coupon_id).maybeSingle();
  if (coupon && coupon.uses_count > 0) {
    await admin.from("coupons").update({ uses_count: coupon.uses_count - 1 }).eq("id", redemption.coupon_id).eq("uses_count", coupon.uses_count);
  }
  await admin.from("coupon_redemptions").delete().eq("id", redemption.id);
  return { ok: true as const };
}
