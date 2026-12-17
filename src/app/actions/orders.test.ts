import { beforeEach, describe, expect, it, vi } from "vitest";
import type { StoreOrder } from "@/lib/orders/types";

const stored = {
  id: "order-1",
  orderNumber: "ELF-100",
  phone: "0593634512",
  isTest: false,
  fulfillmentStatus: "new",
  paymentStatus: "pending",
  deliveryMethod: "Greater Accra delivery",
  createdAt: "2026-12-08T12:00:00.000Z",
  items: [
    {
      productName: "Yara",
      variantLabel: "50 ml",
      quantity: 1,
      sku: "YARA-50",
      unitPriceMinor: 48000,
      productId: "prod-1",
      variantId: "var-1",
    },
  ],
} as StoreOrder;

vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": "203.0.113.9" }),
}));

vi.mock("@/lib/rate-limit", () => ({
  clientIp: (header: string | null) => header?.split(",")[0]?.trim() || "anon",
  visitorIp: (hdrs: { get(name: string): string | null }) =>
    hdrs.get("x-real-ip")?.split(",")[0]?.trim() || hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() || "anon",
  rateLimit: vi.fn(async () => ({ ok: true, remaining: 7 })),
}));

vi.mock("@/lib/orders/store", () => ({
  getOrderByNumber: vi.fn(async (value: string) => {
    const needle = value.trim().replace(/\s+/g, "").toUpperCase();
    return needle === "ELF-100" ? stored : null;
  }),
  getOrderById: vi.fn(),
}));

vi.mock("@/lib/payments/hosted", () => ({
  redirectToHostedPayment: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({
  getAuthContext: vi.fn(async () => ({ user: null, role: null, email: null })),
}));

const { trackOrderAction } = await import("@/app/actions/orders");

const MISS = "We could not find an order with those details.";

function lookup(orderNumber: string, phone: string) {
  const data = new FormData();
  data.set("orderNumber", orderNumber);
  data.set("phone", phone);
  return data;
}

describe("trackOrderAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns the same generic miss for an unknown order and for the wrong phone", async () => {
    const unknown = await trackOrderAction(null, lookup("ELF-999", "0593634512"));
    const wrongPhone = await trackOrderAction(null, lookup("ELF-100", "0241111111"));
    expect(unknown).toEqual({ error: MISS });
    expect(wrongPhone).toEqual({ error: MISS });
    expect(unknown?.error).toBe(wrongPhone?.error);
  });

  it("returns the order when the order number and phone match", async () => {
    const result = await trackOrderAction(null, lookup("ELF-100", "0593634512"));
    expect(result?.error).toBeUndefined();
    expect(result?.orders?.[0]?.orderNumber).toBe("ELF-100");
    expect(result?.orders?.[0]?.items).toEqual([{ name: "Yara", size: "50 ml", quantity: 1 }]);
  });
});
