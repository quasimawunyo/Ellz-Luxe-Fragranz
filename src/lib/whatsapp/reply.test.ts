import { describe, expect, it } from "vitest";
import type { CatalogProduct, FaqItem, StoreSettings } from "@/lib/catalog/types";
import { answerShopWhatsApp, type ShopWhatsAppContext } from "@/lib/whatsapp/reply";

const settings = {
  contactPhone: "0593634512",
  contactEmail: "info@ellzluxefragranz.com",
  location: "Ells Luxe Annex, Pantang",
  deliveryPromise: "Pickup is free at Ells Luxe Annex. Delivery is within 48 hours in Accra, and 1 to 3 working days across Ghana.",
  aboutStory: "EllzLuxe Fragranz is a Ghana-based fragrance boutique at Ells Luxe Annex, Pantang.",
  authenticityNote: "You can visit Ells Luxe Annex, Pantang, and see the bottle.",
  returnsNote: "Tell us within a few days if a bottle arrives damaged.",
  currencyCode: "GHS",
} as StoreSettings;

function product(name: string, brand: string, priceMinor: number): CatalogProduct {
  return {
    id: name,
    slug: name.toLowerCase().replace(/\s+/g, "-"),
    name,
    description: "",
    brand,
    concentration: null,
    categoryId: "cat",
    collectionIds: [],
    featured: false,
    newArrival: false,
    status: "published",
    isDemonstration: false,
    notes: { top: [], heart: [], base: [] },
    images: [],
    variants: [
      {
        id: `${name}-50`,
        sku: "ELF-TEST-50",
        label: "50 ml",
        sizeMl: 50,
        visible: true,
        priceMinor,
        compareAtMinor: null,
        stock: 0,
        trackStock: false,
        stockQuantity: 0,
        lowStockThreshold: null,
      },
    ],
    createdAt: "2026-01-01T00:00:00.000Z",
  };
}

const shop: ShopWhatsAppContext = {
  siteUrl: "https://ellzluxefragranz.com",
  settings,
  products: [product("Yara", "Lattafa", 48000), product("Hawas Black", "Rasasi", 98000)],
  faqs: [
    {
      id: "faq",
      question: "Do you deliver outside Accra?",
      answer: "Yes. Delivery outside Accra takes 1 to 3 working days.",
      requiresOwnerReview: false,
    },
  ] as FaqItem[],
};

describe("answerShopWhatsApp", () => {
  it("greets a new chat from the shop", () => {
    const reply = answerShopWhatsApp("Hello", shop);
    expect(reply).toContain("EllzLuxe Fragranz");
    expect(reply).toContain("Ells Luxe Annex, Pantang");
    expect(reply).toContain("https://ellzluxefragranz.com");
  });

  it("quotes a published bottle and its size", () => {
    const reply = answerShopWhatsApp("How much is Yara 50 ml?", shop);
    expect(reply).toContain("Lattafa Yara");
    expect(reply).toContain("50 ml GH₵480.00");
    expect(reply).toContain("/product/yara");
    expect(reply).not.toContain("Hawas");
  });

  it("uses the shop delivery sentence", () => {
    expect(answerShopWhatsApp("Do you deliver in Accra?", shop)).toContain("48 hours in Accra");
  });

  it("does not invent opening hours or a bank account", () => {
    const reply = answerShopWhatsApp("What time are you open?", shop);
    expect(reply).toContain("Opening hours are not listed");
    expect(reply.toLowerCase()).not.toContain("bank");
  });

  it("says when it cannot answer from the shop", () => {
    const reply = answerShopWhatsApp("Can you book me a flight?", shop);
    expect(reply).toContain("bottle by name");
    expect(reply).not.toContain("flight");
  });
});
