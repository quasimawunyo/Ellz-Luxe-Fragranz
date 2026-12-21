export const DELIVERY_WINDOW = "Delivery within 48 hours in Accra and 1 to 3 working days across Ghana.";

export const DELIVERY_PROMISE = `Pickup is free at Ells Luxe Annex. ${DELIVERY_WINDOW}`;

const PREVIOUS_DELIVERY_WINDOWS = [
  "Delivery takes 48 hours around Accra and 1 to 3 days across the whole of Ghana.",
  "Delivery is within 48 hours in Accra, and 1 to 3 working days across Ghana.",
  "Delivery across Ghana: within 48 hours in Accra and 1 to 3 days across Ghana.",
  "48 hours in Accra, 1 to 3 working days everywhere else",
];

export function sharedDeliveryText(text: string) {
  return PREVIOUS_DELIVERY_WINDOWS.reduce((next, previous) => next.replaceAll(previous, DELIVERY_WINDOW), text);
}

export const SHOP_MAPS_PLACE = "Ells Luxe Annex, Pantang";

export function shopMapsUrl(place = SHOP_MAPS_PLACE) {
  const query = place.trim();
  if (!query) return "";
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function customerHours(hours?: string) {
  const text = hours?.trim() ?? "";
  if (!text || /\[[^\]]+\]/.test(text)) return "";
  return text;
}

export function brandBesideName(brand: string, name: string) {
  const house = brand.trim();
  const bottle = name.trim();
  if (!house) return "";
  if (bottle.toLowerCase().startsWith(house.toLowerCase())) return "";
  return house;
}

export const AUTHENTICITY_NOTE =
  "Most of our bottles come from these houses: Amaran, Armaf, Dolce & Gabbana, Fragrance World, Jean Antoine, Kaly, Khadlaj, L'affair, Lattafa, and Rasasi. You can visit Ells Luxe Annex, Pantang, and see the bottle.";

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

export function deliveryQuoteMessage(
  lines: { name: string; sizeMl: number | null }[],
  place?: { region?: string; area?: string },
) {
  const bottles = lines
    .filter((line) => line.name.trim())
    .map((line) => (line.sizeMl ? `Bottle: ${line.name.trim()}, ${line.sizeMl} ml.` : `Bottle: ${line.name.trim()}.`));
  const list = bottles.length ? bottles.join(" ") : "Bottle: a perfume.";
  const area = place?.area?.trim() ?? "";
  const region = place?.region?.trim() ?? "";
  const where = area && region ? `${area}, ${region}` : area || region;
  const to = where ? ` to ${where}` : "";
  return `Hello EllzLuxe, I would like a delivery quote${to}. ${list}`;
}
