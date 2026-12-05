import { formatMoney } from "@/lib/money";

export function escapeIlike(value: string) {
  return value.replace(/[\\%_]/g, (character) => `\\${character}`);
}

export type CouponRow = {
  id: string;
  code: string;
  discount_type: "percent" | "fixed";
  value_minor: number;
  starts_at: string | null;
  expires_at: string | null;
  max_uses: number | null;
  uses_count: number;
  minimum_order_minor: number | null;
  active: boolean;
};

export type CouponLine = {
  lineMinor: number;
  onSale: boolean;
};

export function couponDiscount(
  coupon: CouponRow,
  lines: CouponLine[],
  now = Date.now(),
  reservedUses = 0,
): { error: string } | { discountMinor: number; code: string } {
  if (!coupon.active) return { error: "That code is not valid." };
  if (coupon.starts_at && new Date(coupon.starts_at).getTime() > now) return { error: "That code is not valid." };
  if (coupon.expires_at && new Date(coupon.expires_at).getTime() <= now) return { error: "That code has expired." };
  if (coupon.max_uses != null && coupon.uses_count + reservedUses >= coupon.max_uses) {
    return { error: "That code has been used up." };
  }
  const goods = lines.reduce((sum, line) => sum + line.lineMinor, 0);
  if (coupon.minimum_order_minor != null && goods < coupon.minimum_order_minor) {
    return { error: `Spend ${formatMoney(coupon.minimum_order_minor)} or more to use this code.` };
  }
  const eligible = lines.filter((line) => !line.onSale).reduce((sum, line) => sum + line.lineMinor, 0);
  if (eligible <= 0) return { error: "This code does not apply to bottles already on sale." };
  const discount =
    coupon.discount_type === "percent"
      ? Math.floor((eligible * coupon.value_minor) / 100)
      : coupon.value_minor;
  if (discount <= 0 || discount >= eligible) return { error: "That code is not valid." };
  return { discountMinor: discount, code: coupon.code };
}
