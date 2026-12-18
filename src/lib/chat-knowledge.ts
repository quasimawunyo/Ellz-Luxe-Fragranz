import { HOUSE_BRANDS } from "@/lib/catalog/brands";
import { publicDescription, shopVariants, stockedCollections } from "@/lib/catalog/helpers";
import { getCollections, getFaqs, getPublishedProducts, getStoreSettings } from "@/lib/catalog/queries";
import { DEMO_SETTINGS } from "@/lib/catalog/seed";
import type { CatalogProduct } from "@/lib/catalog/types";
import { shopShelves } from "@/lib/chat-shelves";
import { heroSubline, topVisibleBrands, visibleHeadline } from "@/lib/home-hero";
import { formatMoney } from "@/lib/money";
import { customerHours, forLabel } from "@/lib/shop-copy";
import { isSoldOut } from "@/lib/stock";
import { safeHttpsUrl, safeSnapchatHandle } from "@/lib/security/urls";
import { formatGhanaPhone, whatsappHref } from "@/lib/whatsapp";

/** Contact details the assistant gives out. Taken from the shop settings already in this repo. */
export const shop = {
  name: "Ellz Luxe Fragranz",
  url: "https://ellzluxefragranz.com",
  whatsappDisplay: formatGhanaPhone(DEMO_SETTINGS.contactPhone),
  whatsappLink: whatsappHref(DEMO_SETTINGS.contactPhone) ?? "",
  email: DEMO_SETTINGS.contactEmail,
};

const LIMIT = 14_000;

function notesOf(product: CatalogProduct) {
  const notes = product.notes;
  if (!notes) return [];
  return [...(notes.top ?? []), ...(notes.heart ?? []), ...(notes.base ?? [])].filter(Boolean);
}

function catalogue(
  products: CatalogProduct[],
  currency: string,
  descriptions: "full" | "short" | "none",
  withNotes: boolean,
) {
  return products.map((product) => {
    const description = publicDescription(product.description);
    return {
      name: product.name,
      brand: product.brand,
      concentration: product.concentration || undefined,
      for: forLabel(product.audience) || undefined,
      category: product.categoryName || undefined,
      scents: product.scentFamilies?.length ? product.scentFamilies : undefined,
      sizes: shopVariants(product).map((variant) => ({
        size: variant.sizeMl ? `${variant.sizeMl} ml` : variant.label,
        price: formatMoney(variant.priceMinor, currency),
        was: variant.compareAtMinor ? formatMoney(variant.compareAtMinor, currency) : undefined,
        inStock: !isSoldOut(variant),
      })),
      description:
        descriptions === "none" ? undefined : descriptions === "short" ? description.slice(0, 180) : description || undefined,
      notes: withNotes && notesOf(product).length ? notesOf(product) : undefined,
      reviews: product.reviewCount ? { average: product.reviewAverage, count: product.reviewCount } : undefined,
      url: `/product/${product.slug}`,
    };
  });
}

/**
 * Everything the assistant knows, as JSON. Uses the same product, price, and FAQ loaders as the WhatsApp replies.
 * Descriptions are shortened only when the catalogue would crowd out the shelves, prices, and scent notes.
 */
export async function loadChatKnowledge(): Promise<string> {
  const [settings, products, faqs, collections] = await Promise.all([
    getStoreSettings(),
    getPublishedProducts(),
    getFaqs(),
    getCollections(),
  ]);
  const origin = shop.url.replace(/\/$/, "");
  const currency = settings.currencyCode || "GHS";
  const phone = settings.contactPhone.trim() || DEMO_SETTINGS.contactPhone;
  const email = settings.contactEmail.trim() || DEMO_SETTINGS.contactEmail;
  const place = settings.location.trim() || DEMO_SETTINGS.location;
  const stocked = stockedCollections(collections, products);

  const shared = {
    shop: {
      name: shop.name,
      url: origin,
      location: place,
      phone: formatGhanaPhone(phone),
      whatsapp: whatsappHref(phone),
      email,
      openingHours: customerHours(settings.openingHours) || "Not listed on the shop.",
      about: settings.aboutStory.trim() || undefined,
      announcement: settings.announcement.trim() || undefined,
      instagram: safeHttpsUrl(settings.instagramUrl) || undefined,
      tiktok: safeHttpsUrl(settings.tiktokUrl) || undefined,
      snapchat: safeSnapchatHandle(settings.snapchatHandle) || undefined,
      scentFamilies: settings.scentFamilies,
      brandOfTheMonth: settings.brandOfTheMonth.trim() || undefined,
      hero: {
        eyebrow: settings.heroEyebrow.trim(),
        headline: visibleHeadline(settings.heroHeadline),
        subline: heroSubline(topVisibleBrands(products, 4), settings.heroSubline),
      },
      maps: place
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`
        : undefined,
    },
    pages: {
      home: "/",
      shop: "/shop",
      new: "/new",
      sale: "/sale",
      search: "/search",
      collections: "/collections",
      brands: "/brands",
      about: "/about",
      contact: "/contact",
      faq: "/faq",
      checkout: "/checkout",
      cart: "/cart",
      track: "/track",
      authenticity: "/authenticity",
      shipping: "/legal/shipping",
      returns: "/legal/returns",
      privacy: "/legal/privacy",
      terms: "/legal/terms",
    },
    brands: HOUSE_BRANDS.map((brand) => ({
      name: brand.name,
      url: `/brands/${brand.slug}`,
    })),
    shelves: shopShelves(products),
    ordering: {
      payment: "Payment is taken at checkout by mobile money or card. An order is not marked paid until that payment is confirmed.",
      email: "Checkout asks for an email address because the receipt is sent there. Tracking uses the order number and the phone or email from checkout.",
      pickup: "Pickup is free at Ells Luxe Annex.",
    },
    delivery: {
      promise: settings.deliveryPromise.trim(),
      shipping: settings.shippingNote.trim(),
      methods: settings.deliveryMethods.map((method) => ({
        id: method.id,
        label: method.label,
        detail: method.description,
        fee: method.id === "pickup" || /pickup/i.test(method.id) ? "Free" : method.amountMinor > 0 ? formatMoney(method.amountMinor, currency) : "Quoted for the area unless a saved fee applies",
      })),
      savedFees: settings.deliveryFees.map((fee) => ({
        region: fee.region,
        area: fee.locality || "the whole region",
        fee: formatMoney(fee.amountMinor, currency),
      })),
    },
    authenticity: {
      note: settings.authenticityNote.trim(),
      howToCheck: settings.authenticityCheck.trim() || "Not listed on the shop.",
      visit: "You can visit Ells Luxe Annex, Pantang, and see the bottle.",
      opened: "Authentic bottles. Opened fragrance is replaced only for a packing or sending error.",
    },
    returns: settings.returnsNote.trim(),
    privacy: `${settings.privacyNote.trim()} Reviews show your first name and last initial.`.trim(),
    contactForm: "The contact page asks for a name and a message, plus a phone number or an email address.",
    terms: settings.termsNote.trim(),
    faqs: faqs
      .filter((item) => !item.requiresOwnerReview)
      .map((item) => ({ question: item.question, answer: item.answer })),
  };

  const listed = stocked.map((collection) => ({
    name: collection.name,
    description: collection.description,
    url: `/collections/${collection.slug}`,
  }));
  const levels: Array<["full" | "short" | "none", boolean, boolean]> = [
    ["full", true, true],
    ["short", true, true],
    ["short", true, false],
    ["none", true, false],
    ["none", false, false],
  ];
  let json = "";
  for (const [descriptions, withNotes, collectionDescriptions] of levels) {
    json = JSON.stringify({
      ...shared,
      collections: collectionDescriptions ? listed : listed.map(({ name, url }) => ({ name, url })),
      products: catalogue(products, currency, descriptions, withNotes),
    });
    if (json.length <= LIMIT) break;
  }
  return json;
}
