import { describe, expect, it } from "vitest";
import { customerHours, deliveryQuoteMessage, shopMapsUrl } from "@/lib/shop-copy";
import { whatsappHref } from "@/lib/whatsapp";
import { averageRating, reviewDisplayName, reviewTextProblem } from "@/lib/reviews/text";

describe("shop maps", () => {
  it("searches Google Maps for the Pantang shop", () => {
    expect(shopMapsUrl()).toBe("https://www.google.com/maps/search/?api=1&query=Ells%20Luxe%20Annex%2C%20Pantang");
    expect(shopMapsUrl()).not.toContain("PLACEHOLDER");
  });
});

describe("opening hours", () => {
  it("hides a bracketed hours placeholder", () => {
    expect(customerHours("[HOURS - Quasi to fill]")).toBe("");
    expect(customerHours("")).toBe("");
    expect(customerHours("  9 to 6  ")).toBe("9 to 6");
  });
});

describe("delivery quote", () => {
  it("names the bottle and size and does not name a fee", () => {
    const message = deliveryQuoteMessage([{ name: "Yara", sizeMl: 50 }], { region: "Greater Accra", area: "East Legon" });
    expect(message).toBe("Hello EllzLuxe, I would like a delivery quote to East Legon, Greater Accra. Bottle: Yara, 50 ml.");
    expect(deliveryQuoteMessage([{ name: "Yara", sizeMl: 50 }], { region: "Ashanti", area: "" })).toBe(
      "Hello EllzLuxe, I would like a delivery quote to Ashanti. Bottle: Yara, 50 ml.",
    );
    expect(whatsappHref("0593634512", message)).toContain(encodeURIComponent(message));
    expect(message.toLowerCase()).not.toContain("gh");
  });

  it("lists every cart bottle", () => {
    const message = deliveryQuoteMessage([
      { name: "Yara", sizeMl: 50 },
      { name: "Hawas Black", sizeMl: 100 },
    ]);
    expect(message).toContain("Bottle: Yara, 50 ml.");
    expect(message).toContain("Bottle: Hawas Black, 100 ml.");
  });
});

describe("reviews", () => {
  it("shows a first name and last initial", () => {
    expect(reviewDisplayName("Ama Mensah")).toBe("Ama M.");
  });

  it("rejects a phone number and a link", () => {
    expect(reviewTextProblem("Call 0593634512")).toBeTruthy();
    expect(reviewTextProblem("See https://example.com")).toBeTruthy();
    expect(reviewTextProblem("Soft and sweet.")).toBeNull();
  });

  it("does not invent an average when there are no reviews", () => {
    expect(averageRating([])).toBeNull();
    expect(averageRating([5, 4])).toBe(4.5);
  });
});
