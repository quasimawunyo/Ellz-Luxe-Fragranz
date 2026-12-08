import { describe, expect, it } from "vitest";
import { launchAttention, lowStockSizes } from "@/lib/admin/launch-checks-format";

describe("launch attention", () => {
  it("lists only the checks that still need a person", () => {
    expect(
      launchAttention({
        underpriced: [{ productName: "Club de Nuit Intense Man", label: "50 ml" }],
        untracked: 2,
        testLike: 1,
        unanswered: 0,
      }),
    ).toEqual([
      {
        text: "1 size is priced under GH₵50",
        href: "/admin/products",
        details: ["Club de Nuit Intense Man, 50 ml"],
      },
      {
        text: "2 sizes are not tracked, so they can never sell out",
        href: "/admin/products/opening",
        details: [],
      },
      {
        text: "1 order looks like a test",
        href: "/admin/orders?view=all&tests=suggest",
        details: [],
      },
    ]);
  });

  it("puts a missing private-settings migration first", () => {
    expect(
      launchAttention({
        underpriced: [{ productName: "Yara", label: "50 ml" }],
        untracked: 0,
        testLike: 0,
        unanswered: 0,
        privateSettingsReady: false,
      }).map((line) => line.text),
    ).toEqual([
      "Run migration 0031: bank and MoMo details are still public",
      "1 size is priced under GH₵50",
    ]);
  });

  it("puts a missing rate-limit migration first", () => {
    expect(
      launchAttention({
        underpriced: [],
        untracked: 0,
        testLike: 0,
        unanswered: 0,
        rateLimitReady: false,
      })[0]?.text,
    ).toBe("Run migration 0032: rate limits only work per server");
  });

  it("puts an unconfirmed Moolre payment first", () => {
    expect(
      launchAttention({
        underpriced: [],
        untracked: 0,
        testLike: 0,
        unanswered: 0,
        paidOrders: 0,
      })[0]?.text,
    ).toBe("No payment has been confirmed through Moolre yet");
  });

  it("stays quiet when the blockers are clear or unknown", () => {
    const clear = { underpriced: [], untracked: 0, testLike: 0, unanswered: 0 };
    expect(launchAttention({ ...clear, privateSettingsReady: true })).toEqual([]);
    expect(launchAttention({ ...clear, rateLimitReady: true })).toEqual([]);
    expect(launchAttention({ ...clear, paidOrders: 4 })).toEqual([]);
    expect(launchAttention({ ...clear, privateSettingsReady: undefined, rateLimitReady: null, paidOrders: null })).toEqual([]);
    expect(launchAttention(clear)).toEqual([]);
  });

  it("lists a paid order that is oversold", () => {
    expect(
      launchAttention({
        underpriced: [],
        untracked: 0,
        testLike: 0,
        unanswered: 0,
        oversold: 1,
      }).map((line) => line.text),
    ).toEqual(["1 paid order is oversold"]);
  });

  it("includes a tracked size at zero", () => {
    expect(
      lowStockSizes([
        {
          name: "Yara",
          variants: [
            { id: "yara-50", label: "50 ml", trackStock: true, stockQuantity: 0, lowStockThreshold: null },
            { id: "yara-100", label: "100 ml", trackStock: false, stockQuantity: 0, lowStockThreshold: null },
          ],
        },
      ]),
    ).toEqual([{ variantId: "yara-50", productName: "Yara", label: "50 ml", quantity: 0 }]);
  });
});
