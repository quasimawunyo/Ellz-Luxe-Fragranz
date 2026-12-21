import { formatMoney } from "@/lib/money";

export type DeliveryZoneFee = {
  zone: string;
  feeCedis: number | "[fee]";
};

/** Edit the fee for each zone. Leave "[fee]" until the amount is set. These figures are shown only. They are not added to the payment. */
export const DELIVERY_ZONE_FEES: DeliveryZoneFee[] = [
  { zone: "Greater Accra", feeCedis: "[fee]" },
  { zone: "Other regions", feeCedis: "[fee]" },
];

export function zoneFeeLabel(feeCedis: DeliveryZoneFee["feeCedis"]) {
  if (typeof feeCedis !== "number") return "Contact us for details";
  return formatMoney(Math.round(feeCedis * 100));
}

export function deliveryFromLabel() {
  const amounts = DELIVERY_ZONE_FEES.flatMap((zone) => (typeof zone.feeCedis === "number" ? [zone.feeCedis] : []));
  if (!amounts.length) return "Contact us for details";
  return `from ${formatMoney(Math.round(Math.min(...amounts) * 100))}`;
}

export function deliveryFeesReady() {
  return DELIVERY_ZONE_FEES.some((zone) => typeof zone.feeCedis === "number");
}
