import { HOUSE_BRANDS } from "@/lib/catalog/brands";
import { lowestPrice, shopVariants, sizeListLabel } from "@/lib/catalog/helpers";
import type { CatalogProduct, StoreSettings } from "@/lib/catalog/types";
import { formatMoney } from "@/lib/money";
import { DELIVERY_PROMISE } from "@/lib/shop-copy";
import { formatGhanaPhone } from "@/lib/whatsapp";

function origin(siteUrl: string) {
  return siteUrl.replace(/\/$/, "");
}

export function llmsText(input: {
  siteUrl: string;
  settings: Pick<
    StoreSettings,
    "contactEmail" | "contactPhone" | "location" | "aboutStory" | "deliveryPromise" | "authenticityNote"
  >;
  products: CatalogProduct[];
  faqs: { question: string; answer: string; requiresOwnerReview: boolean }[];
}) {
  const base = origin(input.siteUrl);
  const phone = formatGhanaPhone(input.settings.contactPhone);
  const delivery = input.settings.deliveryPromise.trim() || DELIVERY_PROMISE;
  const about = input.settings.aboutStory.trim();
  const lines = [
    "# EllzLuxe Fragranz",
    "",
    `> ${about || "Perfume boutique at Ells Luxe Annex, Pantang, Ghana."} ${delivery}`,
    "",
    "EllzLuxe Fragranz sells authentic Middle Eastern and niche perfumes in Ghana. The public shop and this file describe the same business.",
    "",
    "## Facts",
    `- Site: ${base}`,
    `- Location: ${input.settings.location.trim() || "Ells Luxe Annex, Pantang"}`,
    `- Email: ${input.settings.contactEmail.trim()}`,
    `- WhatsApp: ${phone}`,
    `- ${delivery}`,
    "- Payment is by mobile money or card at checkout.",
    "- Opening hours are not listed.",
    "",
    input.settings.authenticityNote.trim(),
    "",
    "## Pages",
    `- [Shop](${base}/shop): every published perfume`,
    `- [New arrivals](${base}/new): bottles recently added`,
    `- [Brands](${base}/brands): houses sold in the shop`,
    `- [Collections](${base}/collections): perfumes grouped by scent`,
    `- [About](${base}/about): the boutique at Ells Luxe Annex, Pantang`,
    `- [Authenticity](${base}/authenticity): how bottles are chosen`,
    `- [Questions](${base}/faq): ordering, delivery, payment, and returns`,
    `- [Contact](${base}/contact): visit, call, WhatsApp, or the contact form`,
    `- [Track an order](${base}/track): look up an order with its number`,
    `- [Shipping](${base}/legal/shipping): pickup and delivery`,
    `- [Returns](${base}/legal/returns): replacements after a purchase`,
    `- [Sitemap](${base}/sitemap.xml): every public page`,
    "",
    "## Brands",
    ...HOUSE_BRANDS.map((brand) => `- [${brand.name}](${base}/brands/${brand.slug})`),
    "",
    "## Perfumes",
  ];
  const products = [...input.products].sort((a, b) => a.brand.localeCompare(b.brand) || a.name.localeCompare(b.name));
  for (const product of products) {
    const visible = shopVariants(product);
    const sizes = sizeListLabel(visible.flatMap((variant) => (variant.sizeMl ? [variant.sizeMl] : [])));
    const price = visible.length ? formatMoney(lowestPrice(product)) : "";
    const detail = [sizes, price ? `from ${price}` : ""].filter(Boolean).join(", ");
    lines.push(`- [${product.brand} ${product.name}](${base}/product/${product.slug})${detail ? `: ${detail}` : ""}`);
  }
  const faqs = input.faqs.filter((item) => !item.requiresOwnerReview);
  if (faqs.length) {
    lines.push("", "## Answers");
    for (const item of faqs) {
      lines.push(`- ${item.question} ${item.answer}`);
    }
  }
  return `${lines.join("\n")}\n`;
}
