import { shopVariants } from "@/lib/catalog/helpers";
import { formatMoney } from "@/lib/money";
import type { CatalogProduct, FaqItem, StoreSettings } from "@/lib/catalog/types";

export type ShopWhatsAppContext = {
  siteUrl: string;
  settings: Pick<
    StoreSettings,
    | "contactPhone"
    | "contactEmail"
    | "location"
    | "deliveryPromise"
    | "aboutStory"
    | "authenticityNote"
    | "returnsNote"
    | "currencyCode"
  >;
  products: CatalogProduct[];
  faqs: FaqItem[];
};

const STOP = new Set([
  "the", "and", "for", "you", "your", "have", "has", "how", "much", "what", "when", "where",
  "who", "can", "could", "please", "with", "this", "that", "from", "about", "price", "cost",
  "buy", "want", "need", "tell", "does", "did", "are", "was", "any", "some", "our", "hello",
  "hey", "good", "morning", "afternoon", "evening",
]);

function tokens(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter((word) => word.length >= 3 && !STOP.has(word));
}

function site(shop: ShopWhatsAppContext) {
  return shop.siteUrl.replace(/\/$/, "");
}

function greeting(shop: ShopWhatsAppContext) {
  const place = shop.settings.location.trim() || "Ells Luxe Annex, Pantang";
  return [
    `Hello, this is EllzLuxe Fragranz, the perfume boutique at ${place}.`,
    "Ask me about a bottle, a size, delivery, pickup, or payment.",
    site(shop),
  ].join("\n");
}

function productScore(message: string, product: CatalogProduct) {
  const haystack = `${product.brand} ${product.name}`.toLowerCase();
  const asked = message.toLowerCase();
  if (product.name.trim().length >= 3 && asked.includes(product.name.toLowerCase())) return 100;
  const words = new Set(tokens(message));
  return tokens(haystack).filter((word) => words.has(word)).length;
}

function productReply(message: string, shop: ShopWhatsAppContext) {
  const ranked = shop.products
    .map((product) => ({ product, score: productScore(message, product) }))
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score || a.product.name.localeCompare(b.product.name));
  if (!ranked.length) return null;
  const size = message.match(/\b(\d+)\s*ml\b/i)?.[1];
  const lines = ranked.slice(0, 3).map(({ product }) => {
    const variants = shopVariants(product);
    const priced = size
      ? [...variants].sort((a, b) => Number(String(b.sizeMl) === size) - Number(String(a.sizeMl) === size))
      : variants;
    const prices = priced
      .slice(0, 4)
      .map((variant) => `${variant.label} ${formatMoney(variant.priceMinor, shop.settings.currencyCode)}`)
      .join(", ");
    return prices
      ? `${product.brand} ${product.name}. ${prices}. ${site(shop)}/product/${product.slug}`
      : null;
  }).filter((line): line is string => Boolean(line));
  if (!lines.length) return null;
  const more = ranked.length > 3 ? "\nName the bottle if you want one of the others." : "";
  return `${lines.join("\n")}${more}`;
}

function looksLike(message: string, pattern: RegExp) {
  return pattern.test(message.toLowerCase());
}

export function answerShopWhatsApp(message: string, shop: ShopWhatsAppContext) {
  const text = message.replace(/\s+/g, " ").trim();
  if (!text) return greeting(shop);

  const products = productReply(text, shop);
  if (products) return products;

  if (looksLike(text, /\b(track|tracking|my order|order number)\b/)) {
    return `Track an order with its number and the phone or email used at checkout. ${site(shop)}/track`;
  }

  if (looksLike(text, /\b(deliver|delivery|shipping|ship|accra|working days)\b/)) {
    return shop.settings.deliveryPromise.trim() || "Pickup is free at Ells Luxe Annex. Delivery is within 48 hours in Accra, and 1 to 3 working days across Ghana.";
  }

  if (looksLike(text, /\b(pickup|pick up|pantang|address|location|visit)\b|\bwhere (are|is)\b/)) {
    const place = shop.settings.location.trim() || "Ells Luxe Annex, Pantang";
    return `EllzLuxe Fragranz is at ${place}. Pickup is free there. ${site(shop)}`;
  }

  if (looksLike(text, /\b(pay|payment|momo|mobile money|card|checkout)\b/)) {
    return `Payment is by mobile money or card at checkout. An order is not marked paid until that payment is confirmed. ${site(shop)}/checkout`;
  }

  if (looksLike(text, /\b(authentic|authenticity|original|fake|real bottle)\b/)) {
    const note = shop.settings.authenticityNote.trim();
    return note ? `${note}\n${site(shop)}/authenticity` : `You can visit Ells Luxe Annex and see the bottle. ${site(shop)}/authenticity`;
  }

  if (looksLike(text, /\b(return|returns|refund|replace)\b/)) {
    const note = shop.settings.returnsNote.trim();
    return note ? `${note}\n${site(shop)}/legal/returns` : `Returns are explained on the shop. ${site(shop)}/legal/returns`;
  }

  if (looksLike(text, /\b(hour|hours|open|opening|close|closed)\b/)) {
    const place = shop.settings.location.trim() || "Ells Luxe Annex, Pantang";
    return `Opening hours are not listed. EllzLuxe Fragranz is at ${place}. Pickup is free there.`;
  }

  if (looksLike(text, /\b(contact|email|phone|call|whatsapp|number)\b/)) {
    const phone = shop.settings.contactPhone.trim();
    const email = shop.settings.contactEmail.trim();
    return [`EllzLuxe Fragranz`, phone, email, site(shop)].filter(Boolean).join("\n");
  }

  if (looksLike(text, /\b(brands?|houses)\b/)) {
    const brands = [...new Set(shop.products.map((product) => product.brand.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    const shown = brands.slice(0, 12).join(", ");
    return shown
      ? `The shop carries ${shown}. ${site(shop)}/brands`
      : `The houses are listed on the shop. ${site(shop)}/brands`;
  }

  const words = new Set(tokens(text));
  const faq = shop.faqs
    .filter((item) => !item.requiresOwnerReview)
    .map((item) => ({
      item,
      score: tokens(item.question).filter((word) => words.has(word)).length,
    }))
    .sort((a, b) => b.score - a.score)[0];
  if (faq && faq.score >= 2) return faq.item.answer.trim();

  if (/^(hi|hello|hey|good morning|good afternoon|good evening|menu|start|help)\b/i.test(text) && text.length < 40) {
    return greeting(shop);
  }

  return `I can answer from the EllzLuxe shop: a bottle by name, delivery, pickup at Ells Luxe Annex, or payment. ${site(shop)}`;
}
