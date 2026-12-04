import { describe, expect, it } from "vitest";
import { DEMO_FAQS, DEMO_PRODUCTS, DEMO_SETTINGS } from "@/lib/catalog/seed";
import { llmsText } from "@/lib/seo-geo";
import { breadcrumbJsonLd, homeJsonLd } from "@/lib/seo-schema";

describe("public shop facts for search", () => {
  it("describes the boutique without hours or bank details", () => {
    const text = llmsText({
      siteUrl: "https://ellzluxefragranz.com",
      settings: DEMO_SETTINGS,
      products: DEMO_PRODUCTS.filter((product) => product.status === "published"),
      faqs: DEMO_FAQS,
    });
    expect(text).toContain("Ells Luxe Annex");
    expect(text).toContain("Pickup is free at Ells Luxe Annex. Delivery is within 48 hours in Accra, and 1 to 3 working days across Ghana.");
    expect(text).toContain("info@ellzluxefragranz.com");
    expect(text).toContain("https://ellzluxefragranz.com/product/yara");
    expect(text).toContain("https://ellzluxefragranz.com/sitemap.xml");
    expect(text.toLowerCase()).not.toContain("fidelity");
    expect(text).not.toContain("2400454612819");
    expect(text).toContain("Opening hours are not listed.");
  });

  it("publishes a store and a website, and does not invent opening hours", () => {
    const graph = homeJsonLd("https://ellzluxefragranz.com/", DEMO_SETTINGS);
    const encoded = JSON.stringify(graph);
    expect(graph["@graph"][0]).toMatchObject({
      "@type": "Store",
      name: "EllzLuxe Fragranz",
      telephone: "+233593634512",
      address: { streetAddress: "Ells Luxe Annex", addressLocality: "Pantang", addressCountry: "GH" },
    });
    expect(graph["@graph"][1]).toMatchObject({ "@type": "WebSite", url: "https://ellzluxefragranz.com" });
    expect(encoded).not.toContain("openingHours");
    expect(encoded).not.toContain("2400454612819");
  });

  it("builds a breadcrumb list from the visible trail", () => {
    expect(breadcrumbJsonLd("https://ellzluxefragranz.com", [{ href: "/", label: "Home" }, { label: "Shop" }])).toMatchObject({
      "@type": "BreadcrumbList",
      itemListElement: [
        { position: 1, name: "Home", item: "https://ellzluxefragranz.com/" },
        { position: 2, name: "Shop" },
      ],
    });
  });
});
