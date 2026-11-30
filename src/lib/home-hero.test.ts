import { describe, expect, it } from "vitest";
import { HERO_DEFAULTS, heroFieldProblem, heroHeadlineParts, heroSubline, visibleHeadline } from "@/lib/home-hero";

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
      "Lattafa, Armaf and more. See and smell them at Ells Luxe Annex, Pantang. Pickup is free. Delivery is within 48 hours in Accra, and 1 to 3 working days across Ghana.",
    );
    expect(heroSubline([{ name: "Lattafa" }], "A shorter line.")).toBe("A shorter line.");
  });
});
