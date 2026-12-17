import { describe, expect, it } from "vitest";
import { HOUSE_BRANDS } from "@/lib/catalog/brands";
import { DEMO_COLLECTIONS, DEMO_PRODUCTS } from "@/lib/catalog/seed";
import { HOME_TITLE, PAGE_DESCRIPTIONS, brandMetaDescription, collectionMetaDescription, productMetaDescription, productMetaTitle } from "@/lib/seo-copy";

const descriptions = [
  ...Object.values(PAGE_DESCRIPTIONS),
  ...DEMO_COLLECTIONS.filter((collection) => collection.slug !== "gift-and-discovery-sets").map((collection) =>
    collectionMetaDescription(collection.description),
  ),
  ...HOUSE_BRANDS.map((brand) => brandMetaDescription(brand.name)),
  ...DEMO_PRODUCTS.filter((product) => product.status === "published").map((product) => productMetaDescription(product)),
];

describe("public meta titles", () => {
  it("names the boutique and the place on the home title", () => {
    expect(HOME_TITLE).toBe("EllzLuxe Fragranz · Perfumes in Pantang, Ghana");
    expect(HOME_TITLE.length).toBeLessThanOrEqual(60);
  });

  it("puts the house in front of a bottle name that does not already include it", () => {
    expect(productMetaTitle({ brand: "Lattafa", name: "Yara", sizeMl: 50 })).toBe(
      "Lattafa Yara 50 ml Price in Ghana · EllzLuxe Fragranz",
    );
    expect(productMetaTitle({ brand: "Lattafa", name: "Lattafa Yara", sizeMl: 50 })).toBe(
      "Lattafa Yara 50 ml Price in Ghana · EllzLuxe Fragranz",
    );
  });

  it("keeps product titles within 60 characters and does not cut a word", () => {
    const titles = [
      productMetaTitle({ brand: "Lattafa", name: "Fire on Ice", sizeMl: 50 }),
      productMetaTitle({ brand: "Rasasi", name: "Hawas Black", sizeMl: 100 }),
      productMetaTitle({ brand: "Dolce & Gabbana", name: "Intenso", sizeMl: 100 }),
      productMetaTitle({ brand: "Fragrance World", name: "Nitro Red", sizeMl: 100 }),
      productMetaTitle({ brand: "L'affair", name: "Pure Spirit", sizeMl: 100 }),
      productMetaTitle({ brand: "Amaran", name: "Silverado 21", sizeMl: 100 }),
      productMetaTitle({ brand: "Jean Antoine", name: "Sehr Al Oud", sizeMl: 100 }),
      productMetaTitle({ brand: "Lattafa", name: "Bade'e Al Oud Sublime", sizeMl: 100 }),
      productMetaTitle({ brand: "Fragrance World", name: "Aventos Blue For Him", sizeMl: 100 }),
      productMetaTitle({ brand: "Armaf", name: "Club de Nuit Intense Man", sizeMl: 50 }),
    ];
    for (const title of titles) {
      expect(title.length, title).toBeLessThanOrEqual(60);
      expect(title.endsWith(" · EllzLuxe Fragranz"), title).toBe(true);
    }
    expect(titles[9]).toBe("Armaf Club de Nuit Intense Man 50 ml · EllzLuxe Fragranz");
    expect(titles[8]).toBe("Fragrance World Aventos Blue For Him · EllzLuxe Fragranz");
  });
});

describe("public meta descriptions", () => {
  it("keeps every description between 70 and 155 characters, with no duplicates or card payments", () => {
    const seen = new Set<string>();
    for (const description of descriptions) {
      expect(description.length, description).toBeGreaterThanOrEqual(70);
      expect(description.length, description).toBeLessThanOrEqual(155);
      expect(description.toLowerCase(), description).not.toContain("card");
      expect(seen.has(description), description).toBe(false);
      seen.add(description);
    }
  });
});
