import { describe, expect, it } from "vitest";
import { DEMO_PRODUCTS } from "@/lib/catalog/seed";
import type { CatalogProduct } from "@/lib/catalog/types";
import { HERO_DEFAULTS, heroFieldProblem, heroHeadlineParts, heroSubline, homeNewArrivals, visibleHeadline } from "@/lib/home-hero";

function bottle(id: string, createdAt: string, patch: Partial<CatalogProduct> = {}): CatalogProduct {
  const base = DEMO_PRODUCTS[0];
  return {
    ...base,
    id,
    slug: id,
    createdAt,
    newArrival: false,
    status: "published",
    ...patch,
    images: patch.images ?? [{ ...base.images[0], id: `${id}-img`, url: `/images/${id}.jpg` }],
    variants: patch.variants ?? base.variants,
  };
}

describe("homepage hero copy", () => {
  it("starts each sentence with a capital", () => {
    expect(HERO_DEFAULTS.headline).toBe("Your scent. *Your signature.*");
  });

  it("puts the phrase inside asterisks in gold", () => {
    expect(heroHeadlineParts("your scent. *your signature.*")).toEqual({
      before: "your scent. ",
      gold: "your signature.",
      after: "",
    });
  });

  it("counts the headline without the asterisks", () => {
    expect(visibleHeadline("*your signature.*")).toBe("your signature.");
    expect(heroFieldProblem({
      headline: `${"a".repeat(81)}`,
      subline: "",
      eyebrow: "Perfume boutique, Pantang",
      primaryLabel: "Shop all perfumes",
      secondaryLabel: "Order on WhatsApp",
      imageAlt: "A bottle",
    })?.error).toBe("The headline can be 80 characters at most.");
  });

  it("names only the brands it is given", () => {
    expect(heroSubline([{ name: "Lattafa" }, { name: "Armaf" }], "")).toBe(
      "We specialize in 100% authentic Middle Eastern, Arabian, and niche perfumes sourced directly from official brand distributors. From deep oud to fresh citrus—discover Lattafa, Armaf, and many more.",
    );
    expect(heroSubline([{ name: "Lattafa" }], "A shorter line.")).toBe("A shorter line.");
  });
});

describe("home new arrivals", () => {
  it("leads with flagged bottles, then fills to ten with the newest", () => {
    const flagged = bottle("flagged", "2026-01-01T00:00:00.000Z", { newArrival: true });
    const newer = Array.from({ length: 12 }, (_, index) =>
      bottle(`new-${index}`, `2026-06-${String(index + 1).padStart(2, "0")}T00:00:00.000Z`),
    );
    const picked = homeNewArrivals([newer[11], flagged, ...newer.slice(0, 11)], 10);
    expect(picked).toHaveLength(10);
    expect(picked[0].id).toBe("flagged");
    expect(picked.slice(1).map((product) => product.id)).toEqual([
      "new-11",
      "new-10",
      "new-9",
      "new-8",
      "new-7",
      "new-6",
      "new-5",
      "new-4",
      "new-3",
    ]);
  });

  it("skips drafts, archived bottles, and a repeated photo", () => {
    const first = bottle("first", "2026-03-03T00:00:00.000Z", { newArrival: true });
    const samePhoto = bottle("same-photo", "2026-03-02T00:00:00.000Z", {
      newArrival: true,
      images: [{ ...first.images[0], url: first.images[0].url }],
    });
    const draft = bottle("draft", "2026-03-04T00:00:00.000Z", { status: "draft", newArrival: true });
    const archived = bottle("archived", "2026-03-05T00:00:00.000Z", { status: "archived" });
    const filler = bottle("filler", "2026-03-01T00:00:00.000Z");
    const picked = homeNewArrivals([draft, archived, samePhoto, filler, first], 10);
    expect(picked.map((product) => product.id)).toEqual(["first", "filler"]);
  });

  it("returns fewer than ten when that is all that can be shown", () => {
    const noSize = bottle("no-size", "2026-04-01T00:00:00.000Z", {
      variants: [{ ...DEMO_PRODUCTS[0].variants[0], sizeMl: null }],
    });
    const only = [bottle("a", "2026-01-01T00:00:00.000Z"), bottle("b", "2026-02-01T00:00:00.000Z"), noSize];
    expect(homeNewArrivals(only, 10).map((product) => product.id)).toEqual(["b", "a"]);
  });
});
