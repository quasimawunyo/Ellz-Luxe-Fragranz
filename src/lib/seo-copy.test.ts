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
    expect(productMetaTitle({ brand: "Lattafa", name: "Yara", sizeMl: 50 })).toBe("Lattafa Yara 50 ml Price in Ghana");
    expect(productMetaTitle({ brand: "Lattafa", name: "Lattafa Yara", sizeMl: 50 })).toBe("Lattafa Yara 50 ml Price in Ghana");
    expect(productMetaTitle({ brand: "Lattafa", name: "Yara", sizeMl: 50 }).length).toBeLessThanOrEqual(39);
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
