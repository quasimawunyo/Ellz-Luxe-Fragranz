export const DEFAULT_CURRENCY = "GHS";
export const MINOR_UNITS = 100;
export const MIN_UNIT_PRICE_MINOR = 5000;

export function assertMinorAmount(amountMinor: number) {
  if (!Number.isInteger(amountMinor) || amountMinor < 0) {
    throw new Error("Amount must be a non-negative integer in minor units.");
  }
}

export function addMinor(...amounts: number[]) {
  return amounts.reduce((sum, amount) => {
    assertMinorAmount(amount);
    return sum + amount;
  }, 0);
}

export function multiplyMinor(unitMinor: number, quantity: number) {
  assertMinorAmount(unitMinor);
  if (!Number.isInteger(quantity) || quantity < 0) {
    throw new Error("Quantity must be a non-negative integer.");
  }
  return unitMinor * quantity;
}

export function lineTotalMinor(unitMinor: number, quantity: number) {
  return multiplyMinor(unitMinor, quantity);
}

export function cartTotals(lines: { unitMinor: number; quantity: number }[]) {
  const subtotalMinor = lines.reduce(
    (sum, line) => addMinor(sum, lineTotalMinor(line.unitMinor, line.quantity)),
    0,
  );
  return { subtotalMinor };
}

export function orderGrandTotal(subtotalMinor: number, shippingMinor: number) {
  return addMinor(subtotalMinor, shippingMinor);
}

export function formatMoney(
  amountMinor: number,
  currencyCode: string = DEFAULT_CURRENCY,
) {
  assertMinorAmount(amountMinor);
  const amount = new Intl.NumberFormat("en-GH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amountMinor / MINOR_UNITS);
  if (currencyCode === "GHS") return `GH₵${amount}`;
  return `${currencyCode} ${amount}`;
}

export function unitPriceProblem(priceMinor: number) {
  if (!Number.isInteger(priceMinor) || priceMinor < MIN_UNIT_PRICE_MINOR) {
    return `A price is under ${formatMoney(MIN_UNIT_PRICE_MINOR)}. It cannot be checked out.`;
  }
  return null;
}

export function cedisInputFromMinor(amountMinor: number) {
  assertMinorAmount(amountMinor);
  return `${Math.trunc(amountMinor / MINOR_UNITS)}.${String(amountMinor % MINOR_UNITS).padStart(2, "0")}`;
}

export function minorFromCedisInput(value: unknown) {
  if (value === "" || value == null) return null;
  const raw = String(value).trim().replace(/,/g, "");
  if (!raw) return null;
  const parsed = Number.parseFloat(raw);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return Math.round(parsed * MINOR_UNITS);
}
