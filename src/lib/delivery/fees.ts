import { GHANA_REGIONS, type GhanaRegion } from "@/lib/ghana";
import { minorFromCedisInput } from "@/lib/money";

export type DeliveryFee = {
  region: GhanaRegion;
  locality: string;
  amountMinor: number;
};

export type DeliveryQuote =
  | { kind: "free"; amountMinor: 0 }
  | { kind: "priced"; amountMinor: number }
  | { kind: "quoted"; amountMinor: 0 };

function tidy(value: string) {
  return value.trim().replace(/\s+/g, " ");
}

function samePlace(left: string, right: string) {
  return tidy(left).toLowerCase() === tidy(right).toLowerCase();
}

export function isGhanaRegion(value: string): value is GhanaRegion {
  return (GHANA_REGIONS as readonly string[]).includes(value);
}

export function deliveryFeesFromSetting(value: unknown): DeliveryFee[] {
  if (!Array.isArray(value)) return [];
  const fees: DeliveryFee[] = [];
  for (const row of value) {
    if (!row || typeof row !== "object") continue;
    const record = row as { region?: unknown; locality?: unknown; amountMinor?: unknown };
    const region = tidy(String(record.region ?? ""));
    const amountMinor = Number(record.amountMinor);
    if (!isGhanaRegion(region) || !Number.isInteger(amountMinor) || amountMinor <= 0) continue;
    fees.push({ region, locality: tidy(String(record.locality ?? "")), amountMinor });
  }
  return fees;
}

export function formatDeliveryFees(fees: DeliveryFee[]) {
  return fees
    .map((fee) => (fee.locality ? `${fee.region} | ${fee.locality} | ${fee.amountMinor / 100}` : `${fee.region} | ${fee.amountMinor / 100}`))
    .join("\n");
}

export function parseDeliveryFeeLines(source: string): { fees: DeliveryFee[]; error: string | null } {
  const fees: DeliveryFee[] = [];
  const lines = source.split("\n").map((line) => line.trim()).filter(Boolean);
  for (const line of lines) {
    const parts = line.split("|").map((part) => tidy(part));
    const region = parts[0] ?? "";
    if (!isGhanaRegion(region)) return { fees: [], error: `Use a Ghana region. “${region || line}” is not one.` };
    const amountText = parts.length >= 3 ? parts[2] : parts[1];
    const locality = parts.length >= 3 ? parts[1] : "";
    const amountMinor = minorFromCedisInput(amountText);
    if (amountMinor == null || amountMinor <= 0) return { fees: [], error: `Enter a fee above zero for ${region}.` };
    fees.push({ region, locality, amountMinor });
  }
  return { fees, error: null };
}

export function quoteDelivery(input: {
  methodId: string;
  region: string;
  locality: string;
  fees: DeliveryFee[];
}): DeliveryQuote {
  if (input.methodId === "pickup" || /pickup/i.test(input.methodId)) return { kind: "free", amountMinor: 0 };
  const region = tidy(input.region);
  const locality = tidy(input.locality);
  const rows = input.fees.filter((fee) => samePlace(fee.region, region));
  if (locality) {
    const exact = rows.find((fee) => samePlace(fee.locality, locality));
    if (exact) return { kind: "priced", amountMinor: exact.amountMinor };
  }
  const regionWide = rows.find((fee) => !tidy(fee.locality));
  if (!locality && regionWide) return { kind: "priced", amountMinor: regionWide.amountMinor };
  return { kind: "quoted", amountMinor: 0 };
}
