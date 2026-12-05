import { describe, expect, it } from "vitest";
import { categoryCountText, categoryDeleteError, categoryProductCounts, discountedVariantOffers, filterProducts, homepageNewArrivals, isDiscounted, isNewProduct, publicDescription, shelfDescription, shopReviewHighlight, stockedCategories, stockedCollections, takeUniqueBottles, unusedPicture } from "@/lib/catalog/helpers";
import { DEMO_PRODUCTS } from "@/lib/catalog/seed";

describe("catalog filters", () => {
  it("filters by search text against real product data", () => {
    const result = filterProducts(DEMO_PRODUCTS, { q: "oud", sort: "featured", page: 1 });
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((product) => JSON.stringify(product).toLowerCase().includes("oud"))).toBe(true);
  });

  it("filters by house brand slug", () => {
    const result = filterProducts(DEMO_PRODUCTS, { brand: "lattafa", sort: "featured", page: 1 });
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((product) => product.brand === "Lattafa")).toBe(true);
  });

  it("treats recent products as new", () => {
    expect(isNewProduct({ ...DEMO_PRODUCTS[0], createdAt: new Date().toISOString() })).toBe(true);
    expect(isNewProduct({ ...DEMO_PRODUCTS[0], createdAt: "2020-01-01T00:00:00.000Z" })).toBe(false);
    expect(
      isNewProduct({ ...DEMO_PRODUCTS[0], createdAt: "2020-01-01T00:00:00.000Z", newArrival: true }),
    ).toBe(true);
  });

  it("filters shop to new arrivals", () => {
    const result = filterProducts(DEMO_PRODUCTS, { arrival: "1", sort: "featured", page: 1 });
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((product) => product.newArrival || isNewProduct(product))).toBe(true);
  });

  it("hides the photography note and lists featured bottles with the other new arrivals", () => {
    expect(publicDescription("Lattafa Yara eau de parfum. Photographed from the house bottle.")).toBe(
      "Lattafa Yara eau de parfum.",
    );
    const featuredNew = { ...DEMO_PRODUCTS[0], featured: true, newArrival: true, createdAt: "2026-03-02T00:00:00.000Z" };
    const quietNew = { ...DEMO_PRODUCTS[1], featured: false, newArrival: true, createdAt: "2026-03-01T00:00:00.000Z" };
    const arrivals = homepageNewArrivals([quietNew, featuredNew]);
    expect(arrivals.map((product) => product.id)).toEqual([featuredNew.id, quietNew.id]);
  });

  it("hides empty collections and fills a bare description from the real sizes", () => {
    const products = DEMO_PRODUCTS.filter((product) => product.status === "published");
    const visible = stockedCollections(
      [{ id: "col-gifts", slug: "gift-and-discovery-sets" }, { id: products[0].collectionIds[0], slug: "stocked" }],
      products,
    );
    expect(visible.map((collection) => collection.id)).toEqual([products[0].collectionIds[0]]);
    const categories = stockedCategories(
      [
        { id: "cat-discovery", slug: "discovery-and-gifts" },
        { id: products[0].categoryId, slug: "eau-de-parfum" },
      ],
      products,
    );
    expect(categories.map((category) => category.id)).toEqual([products[0].categoryId]);
    const island = products.find((product) => product.slug === "island-sun");
    expect(island).toBeTruthy();
    expect(shelfDescription(island!)).toBe("Khadlaj Island Sun eau de parfum, 50 ml and 100 ml.");
    const aventos = products.find((product) => product.slug === "aventos-blue-for-him");
    expect(shelfDescription(aventos!)).toBe("Fragrance World Aventos Blue For Him eau de parfum, 50 ml and 100 ml.");
    expect(shelfDescription({ ...island!, description: "Fragrance World Night Club is Eau de Parfum for him." })).toBe(
      "Fragrance World Night Club is Eau de Parfum for him.",
    );
  });

  it("treats a higher compare-at price as a discount", () => {
    const product = DEMO_PRODUCTS[0];
    expect(isDiscounted(product)).toBe(false);
    expect(discountedVariantOffers(product)).toEqual([]);
    const discounted = {
      ...product,
      variants: [
        { ...product.variants[0], priceMinor: 40000, compareAtMinor: 48000 },
        { ...product.variants[0], id: "full", priceMinor: 68000, compareAtMinor: null },
      ],
    };
    expect(isDiscounted(discounted)).toBe(true);
    expect(discountedVariantOffers(discounted).map((variant) => variant.priceMinor)).toEqual([40000]);
  });

  it("counts each published product once and keeps drafts hidden", () => {
    const products = [
      { id: "yara", categoryId: "edp", status: "published" },
      { id: "yara", categoryId: "edp", status: "published" },
      { id: "asad", categoryId: "edp", status: "draft" },
      { id: "set", categoryId: "gifts", status: "draft" },
      { id: "shared", categoryId: "edp", status: "published" },
      { id: "shared", categoryId: "gifts", status: "published" },
    ];
    const counts = categoryProductCounts(products);
    expect(counts.onShop.get("edp")).toBe(2);
    expect(counts.hidden.get("edp")).toBe(1);
    expect(counts.onShop.get("gifts") ?? 0).toBe(1);
    expect(counts.hidden.get("gifts")).toBe(1);
    expect(counts.sharedPublished).toBe(1);
    expect(categoryCountText(9, 0)).toBe("9 products");
    expect(categoryCountText(1, 0)).toBe("1 product");
    expect(categoryCountText(9, 2)).toBe("9 on the shop, 2 hidden");
    expect(categoryDeleteError(16, 125)).toBe(
      "This category has 16 on the shop, 125 hidden. Move or archive its products first.",
    );
    expect(categoryDeleteError(0, 0)).toBeNull();
  });

  it("keeps each bottle and each picture once", () => {
    const bottles = [
      { id: "yara", picture: "/images/products/yara.jpg" },
      { id: "yara-again", picture: "/images/products/yara.jpg" },
      { id: "oud", picture: "/images/products/oud-noir.jpg" },
    ];
    const seenIds = new Set<string>();
    const seenPictures = new Set<string>();
    const picked = takeUniqueBottles(bottles, seenIds, seenPictures, (bottle) => bottle.picture);
    expect(picked.map((bottle) => bottle.id)).toEqual(["yara", "oud"]);
    expect(unusedPicture(["/images/products/yara.jpg", "/images/products/kaly-vardy.jpg"], seenPictures)).toBe(
      "/images/products/kaly-vardy.jpg",
    );
  });

  it("weights the shop rating by how many reviews each bottle has", () => {
    const highlight = shopReviewHighlight([
      { id: "few", reviewAverage: 5, reviewCount: 1 },
      { id: "many", reviewAverage: 4, reviewCount: 9 },
    ]);
    expect(highlight).toEqual({ average: 4.1, count: 10, productId: "many" });
    expect(shopReviewHighlight([{ id: "quiet", reviewAverage: null, reviewCount: 0 }])).toBeNull();
  });

  it("sorts by price ascending", () => {
    const result = filterProducts(DEMO_PRODUCTS, { sort: "price-asc", page: 1 });
    const prices = result.map((product) => Math.min(...product.variants.map((v) => v.priceMinor)));
    expect([...prices].sort((a, b) => a - b)).toEqual(prices);
  });
});
