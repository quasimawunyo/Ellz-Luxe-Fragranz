import { expect, it } from "vitest";
import { shopShelves } from "@/lib/chat-shelves";
import type { CatalogProduct } from "@/lib/catalog/types";

function bottle(id: string, createdAt: string, featured = false): CatalogProduct {
  return {
    id,
    slug: id,
    name: id,
    description: "",
    brand: "Lattafa",
    concentration: null,
    categoryId: "cat",
    collectionIds: [],
    featured,
    newArrival: false,
    status: "published",
    isDemonstration: false,
    notes: { top: [], heart: [], base: [] },
    images: [{ id: `img-${id}`, url: `/images/${id}.jpg`, alt: "", position: 0 }],
    variants: [
      {
        id: `var-${id}`,
        sku: id,
        label: "50 ml",
        sizeMl: 50,
        priceMinor: 10000,
        compareAtMinor: null,
        stock: 1,
        trackStock: false,
        stockQuantity: 1,
        lowStockThreshold: null,
      },
    ],
    createdAt,
  };
}

it("lists the homepage shelves and keeps the five newest bottles out of best sellers", () => {
  const products = [
    bottle("newest", "2026-06-06T00:00:00.000Z", true),
    bottle("second", "2026-05-05T00:00:00.000Z", true),
    bottle("third", "2026-04-04T00:00:00.000Z", true),
    bottle("fourth", "2026-03-03T00:00:00.000Z", true),
    bottle("fifth", "2026-02-02T00:00:00.000Z", true),
    bottle("older-featured", "2026-01-01T00:00:00.000Z", true),
    bottle("plain", "2025-12-01T00:00:00.000Z"),
  ];

  const shelves = shopShelves(products);

  expect(shelves.newArrivals[0]).toBe("/product/newest");
  expect(shelves.newArrivals).toHaveLength(7);
  expect(shelves.bestsellers).toEqual(["/product/older-featured"]);
  expect(shelves.featuredOffer).toBe("/product/newest");
  expect(shelves.flashSales).toEqual([]);
});
