import { describe, expect, it } from "vitest";
import { parseDeliveryFeeLines, quoteDelivery, type DeliveryFee } from "@/lib/delivery/fees";

const fees: DeliveryFee[] = [
  { region: "Greater Accra", locality: "East Legon", amountMinor: 2000 },
  { region: "Greater Accra", locality: "", amountMinor: 2500 },
  { region: "Ashanti", locality: "", amountMinor: 4000 },
];

describe("delivery fees", () => {
  it("prices a named Accra area, a region fee, and leaves an unset area quoted", () => {
    expect(quoteDelivery({ methodId: "accra", region: "Greater Accra", locality: "East Legon", fees })).toEqual({
      kind: "priced",
      amountMinor: 2000,
    });
    expect(quoteDelivery({ methodId: "accra", region: "Greater Accra", locality: "", fees })).toEqual({
      kind: "priced",
      amountMinor: 2500,
    });
    expect(quoteDelivery({ methodId: "national", region: "Ashanti", locality: "Kumasi", fees })).toEqual({
      kind: "priced",
      amountMinor: 4000,
    });
    expect(quoteDelivery({ methodId: "accra", region: "Greater Accra", locality: "Madina", fees: [fees[0]] })).toEqual({
      kind: "quoted",
      amountMinor: 0,
    });
    expect(quoteDelivery({ methodId: "national", region: "Ashanti", locality: "", fees })).toEqual({
      kind: "priced",
      amountMinor: 4000,
    });
    expect(quoteDelivery({ methodId: "pickup", region: "Greater Accra", locality: "East Legon", fees })).toEqual({
      kind: "free",
      amountMinor: 0,
    });
  });

  it("keeps today's quote when no fee is saved", () => {
    expect(quoteDelivery({ methodId: "accra", region: "Greater Accra", locality: "Madina", fees: [] })).toEqual({
      kind: "quoted",
      amountMinor: 0,
    });
  });

  it("reads the admin lines and rejects an unknown region", () => {
    expect(parseDeliveryFeeLines("Greater Accra | East Legon | 20\nAshanti | 40").fees).toEqual([
      { region: "Greater Accra", locality: "East Legon", amountMinor: 2000 },
      { region: "Ashanti", locality: "", amountMinor: 4000 },
    ]);
    expect(parseDeliveryFeeLines("Labone | 20").error).toMatch(/Ghana region/);
  });
});
