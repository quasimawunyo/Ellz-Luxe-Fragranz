import { describe, expect, it } from "vitest";
import {
  descriptionPatternIndex,
  descriptionShouldBeReplaced,
  generateProductDescription,
  isPlaceholderDescription,
  publishingNeedsDescription,
  resolveProductDescription,
  type ProductDescriptionInput,
} from "@/lib/catalog/describe";

const full: ProductDescriptionInput = {
  brand: "Khadlaj",
  name: "Oud Noir",
  slug: "oud-noir",
  concentration: "Eau de Parfum",
  audience: "unisex",
  notes: {
    top: ["raspberry", "saffron"],
    heart: ["rose", "incense", "cypriol"],
    base: ["oud", "amber", "patchouli"],
  },
  scentFamilies: ["oud-and-woody", "floral"],
  sizesMl: [100, 50],
};

function text(overrides: Partial<ProductDescriptionInput> = {}) {
  return generateProductDescription({ ...full, ...overrides });
}

describe("generateProductDescription", () => {
  it("names the bottle, the notes in order, the sizes, and who it suits", () => {
    const description = text();
    expect(description).toContain("Khadlaj Oud Noir");
    expect(description).toContain("Eau de Parfum");
    expect(description).toContain("for everyone");
    expect(description).toContain("50 ml and 100 ml");
    expect(description).toContain("opens with raspberry and saffron, then rose, incense, and cypriol, and oud, amber, and patchouli sit underneath");
    expect(description).toContain("It suits anyone who likes oud and woody and floral fragrances.");
    expect(description.toLowerCase()).not.toMatch(/authentic|original|inspired|award|longevity|projection/);
  });

  it("does not mention notes when none were entered", () => {
    const description = text({ notes: { top: [], heart: [], base: [] }, slug: "no-notes" });
    expect(description).not.toMatch(/opens with|then |underneath|notes/i);
    expect(description).toContain("Khadlaj Oud Noir");
  });

  it("names only the top notes when the other groups are empty", () => {
    const description = text({
      notes: { top: ["apple", "bergamot"], heart: [], base: ["", " "] },
      slug: "top-only",
    });
    expect(description).toContain("opens with apple and bergamot");
    expect(description).not.toMatch(/then |underneath/);
  });

  it("skips the last sentence when no scent family was entered", () => {
    const description = text({ scentFamilies: [], slug: "no-family" });
    expect(description).not.toMatch(/suits|who likes/);
    expect(description).toContain("opens with raspberry and saffron");
  });

  it("uses everyone and anyone for a unisex bottle", () => {
    const description = text({ audience: "unisex", slug: "shared" });
    expect(description).toContain("for everyone");
    expect(description).toContain("anyone who likes");
    expect(description).not.toMatch(/\bfor him\b|\bfor her\b|\ba man\b|\ba woman\b/);
  });

  it("says him and a man, or her and a woman", () => {
    expect(text({ audience: "him", slug: "for-him" })).toMatch(/for him\b[\s\S]*a man who likes/);
    expect(text({ audience: "her", slug: "for-her" })).toMatch(/for her\b[\s\S]*a woman who likes/);
  });

  it("names one size, and two sizes with and", () => {
    expect(text({ sizesMl: [50], slug: "one-size" })).toContain("in 50 ml");
    expect(text({ sizesMl: [50], slug: "one-size" })).not.toContain("50 ml and");
    const two = text({ sizesMl: [50, 100], notes: { top: [], heart: [], base: [] }, scentFamilies: [], slug: "two-sizes" });
    expect(two).toContain("50 ml and 100 ml");
  });

  it("does not repeat a brand that is already in the name", () => {
    const description = text({ brand: "Lattafa", name: "Lattafa Yara", slug: "lattafa-yara" });
    expect(description).toContain("Lattafa Yara");
    expect(description).not.toContain("Lattafa Lattafa");
  });

  it("stays at least 60 characters when the brand and name exist", () => {
    const samples: ProductDescriptionInput[] = [
      { brand: "A", name: "B", slug: "ab" },
      { brand: "Seer", name: "Al Oud", slug: "sehr", audience: "him", sizesMl: [50] },
      { brand: "Lattafa", name: "Yara", slug: "yara", concentration: "Eau de Parfum", audience: "her" },
      full,
    ];
    for (const sample of samples) {
      expect(generateProductDescription(sample).length).toBeGreaterThanOrEqual(60);
    }
  });

  it("picks one of four wordings from the slug and keeps that choice", () => {
    const markers = [" is Eau de Parfum for ", "For everyone, ", ", Eau de Parfum for ", " is for everyone, and it is "];
    const seen = new Set<number>();
    for (let index = 0; index < 40; index += 1) {
      const slug = `bottle-${index}`;
      const description = text({ slug, scentFamilies: [], notes: { top: [], heart: [], base: [] }, sizesMl: [] });
      const pattern = markers.findIndex((marker) => description.includes(marker));
      expect(pattern).toBe(descriptionPatternIndex(slug));
      seen.add(pattern);
      expect(generateProductDescription({ ...full, slug })).toBe(generateProductDescription({ ...full, slug }));
    }
    expect(seen).toEqual(new Set([0, 1, 2, 3]));
  });

  it("leaves a written description of 60 characters or more, and replaces a short or placeholder one", () => {
    const written = "Khadlaj Oud Noir is the rose and oud bottle the owner described for the evening wear.";
    expect(written.length).toBeGreaterThanOrEqual(60);
    expect(descriptionShouldBeReplaced(written)).toBe(false);
    expect(resolveProductDescription(written, full)).toBe(written);
    expect(descriptionShouldBeReplaced("")).toBe(true);
    expect(descriptionShouldBeReplaced("Too short to keep.")).toBe(true);
    expect(isPlaceholderDescription("Khadlaj Oud Noir eau de parfum, 50 ml.")).toBe(true);
    expect(descriptionShouldBeReplaced("Khadlaj Oud Noir eau de parfum, 50 ml.")).toBe(true);
    expect(resolveProductDescription("Kaly Vardy eau de parfum, 50 ml.", full)).toBe(generateProductDescription(full));
    expect(resolveProductDescription(written, full)).not.toContain("opens with");
  });

  it("fills a short description when a draft is published and leaves a written one", () => {
    expect(publishingNeedsDescription("draft", "published", "")).toBe(true);
    expect(publishingNeedsDescription("draft", "published", "Too short to publish.")).toBe(true);
    const written = "Khadlaj Oud Noir is the rose and oud bottle the owner described for the evening wear.";
    expect(publishingNeedsDescription("draft", "published", written)).toBe(false);
    expect(publishingNeedsDescription("published", "published", "")).toBe(false);
    expect(publishingNeedsDescription("draft", "archived", "")).toBe(false);
    expect(publishingNeedsDescription(null, "published", "")).toBe(false);
  });
});
