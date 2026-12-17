import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": "203.0.113.8" }),
}));

vi.mock("next/cache", () => ({
  updateTag: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/orders/store", () => ({
  createPendingOrder: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({
  getAuthContext: vi.fn(async () => ({ user: null })),
}));

vi.mock("@/lib/notify/order", () => ({
  notifyAnnexOfOrder: vi.fn(),
}));

vi.mock("@/lib/payments/hosted", () => ({
  redirectToHostedPayment: vi.fn(),
}));

vi.mock("@/lib/rate-limit", () => ({
  clientIp: (header: string | null) => header?.split(",")[0]?.trim() || "anon",
  visitorIp: (hdrs: { get(name: string): string | null }) =>
    hdrs.get("x-real-ip")?.split(",")[0]?.trim() || hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() || "anon",
  rateLimit: vi.fn(async () => ({ ok: true, remaining: 2 })),
}));

const { createPendingOrder } = await import("@/lib/orders/store");
const { rateLimit } = await import("@/lib/rate-limit");
const { placeOrderAction } = await import("@/app/actions/checkout");

function checkoutForm(overrides: Record<string, string> = {}) {
  const fields: Record<string, string> = {
    fullName: "Ama Mensah",
    email: "ama@example.com",
    phone: "0240000000",
    region: "Greater Accra",
    locality: "East Legon",
    addressLine: "12 Boundary Road",
    deliveryMethodId: "accra",
    openedAt: String(Date.now() - 5_000),
    ...overrides,
  };
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

describe("placeOrderAction", () => {
  beforeEach(() => {
    vi.mocked(createPendingOrder).mockReset();
    vi.mocked(rateLimit).mockReset();
    vi.mocked(rateLimit).mockResolvedValue({ ok: true, remaining: 2 });
  });

  it("creates no order when the honeypot is filled", async () => {
    const result = await placeOrderAction(null, checkoutForm({ company_website: "https://spam.example" }));
    expect(createPendingOrder).not.toHaveBeenCalled();
    expect(result.error).toBeTruthy();
  });

  it("stops a further submission when the hourly limit is reached", async () => {
    vi.mocked(rateLimit).mockResolvedValue({ ok: false, remaining: 0 });
    const result = await placeOrderAction(null, checkoutForm());
    expect(createPendingOrder).not.toHaveBeenCalled();
    expect(result.error).toBe("Please wait before sending another message.");
  });

  it("returns a phone field error and creates no order for an invalid phone", async () => {
    const result = await placeOrderAction(null, checkoutForm({ phone: "not-a-phone" }));
    expect(createPendingOrder).not.toHaveBeenCalled();
    expect(result.fields?.phone).toBe("Enter a valid phone number.");
  });
});
