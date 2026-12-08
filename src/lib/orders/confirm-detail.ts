import { formatMoney, minorFromCedisInput } from "@/lib/money";

export type ConfirmKind = "payment" | "cancel" | "refund";

export type ConfirmContext = {
  currencyCode: string;
  totalMinor: number;
  paidMinor: number;
  stockApplied: boolean;
  isTest: boolean;
};

export function confirmDetail(kind: ConfirmKind, form: HTMLFormElement, ctx: ConfirmContext) {
  if (kind === "payment") {
    const amount = minorFromCedisInput(new FormData(form).get("amount"));
    const money = amount && amount > 0 ? formatMoney(amount, ctx.currencyCode) : "the amount you entered";
    return `Record a payment of ${money}. Stock is not returned.`;
  }

  const returning = new FormData(form).get("returnToStock") === "on";
  if (kind === "cancel") {
    const stock = returning
      ? ctx.stockApplied
        ? "Stock held for this order will be returned."
        : "No stock was held, so nothing is returned."
      : "Stock stays as it is.";
    return `Cancel this order. The order total stays ${formatMoney(ctx.totalMinor, ctx.currencyCode)}. ${stock}`;
  }

  const stock = returning
    ? ctx.isTest
      ? "This is a test order, so stock is not returned."
      : ctx.stockApplied
        ? "Stock held for this order will be returned."
        : "No stock was held, so nothing is returned."
    : "Stock stays as it is.";
  return `Record a refund of ${formatMoney(ctx.paidMinor || ctx.totalMinor, ctx.currencyCode)}. ${stock}`;
}
