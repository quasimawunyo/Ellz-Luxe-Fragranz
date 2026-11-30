export const DELIVERY_PROMISE =
  "Pickup is free at Ells Luxe Annex. Delivery across Ghana: within 48 hours in Accra and 1 to 3 days across Ghana.";

export const AUTHENTICITY_NOTE =
  "Most of our bottles come from these houses: Afnan Perfumes, Amaran, Armaf, Fragrance World, French Avenue, Giorgio Armani, Khadlaj Perfumes, L'Affair, Lattafa, Maison Alhambra, Parfum de Mirage, and Versace. You can visit Ells Luxe Annex, Pantang, and see the bottle.";

export const SCENT_FAMILIES = [
  "Oud and woody",
  "Sweet and gourmand",
  "Fresh and citrus",
  "Floral",
  "Spicy and amber",
  "Aquatic",
  "Musky and powdery",
  "Leather",
  "Fruity",
] as const;

export const FOR_OPTIONS = [
  { value: "him", label: "Him" },
  { value: "her", label: "Her" },
  { value: "unisex", label: "Unisex" },
] as const;

export type FragranceFor = (typeof FOR_OPTIONS)[number]["value"];

export function scentSlug(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function forLabel(value: string | null | undefined) {
  return FOR_OPTIONS.find((option) => option.value === value)?.label ?? "";
}

export function deliveryQuoteMessage(lines: { name: string; sizeMl: number | null }[]) {
  const bottles = lines
    .filter((line) => line.name.trim())
    .map((line) => (line.sizeMl ? `Bottle: ${line.name.trim()}, ${line.sizeMl} ml.` : `Bottle: ${line.name.trim()}.`));
  const list = bottles.length ? bottles.join(" ") : "Bottle: a perfume.";
  return `Hello EllzLuxe, I would like a delivery quote to [your area]. ${list}`;
}
