import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CheckoutInput } from "@/lib/validations";

type Row = Record<string, unknown>;

const checkout: CheckoutInput = {
  fullName: "Ama Mensah",
  email: "ama@example.com",
  phone: "0240000000",
  region: "Greater Accra",
  locality: "East Legon",
  addressLine: "12 Boundary Road",
  deliveryMethodId: "accra",
};

const orderRow: Row = {
  id: "order-1",
  order_number: "ELF-TEST1",
  user_id: null,
  email: checkout.email,
  full_name: checkout.fullName,
  phone: checkout.phone,
  region: checkout.region,
  locality: checkout.locality,
  address_line: checkout.addressLine,
  delivery_method: "Greater Accra delivery",
  notes: null,
  currency_code: "GHS",
  subtotal_minor: 48000,
  shipping_minor: 0,
  total_minor: 48000,
  order_status: "open",
  payment_status: "pending",
  fulfillment_status: "new",
  tracking_number: null,
  needs_attention: false,
  attention_note: null,
  stock_applied: false,
  is_test: false,
  awaiting_review: false,
  coupon_code: null,
  discount_minor: 0,
  created_at: "2026-12-08T00:00:00.000Z",
};

let failPaymentInsert = false;
let tables: Record<string, Row[]> = {};

function query(rows: Row[], failInsert: boolean) {
  const filters: { column: string; value: unknown }[] = [];
  let mode: "select" | "insert" | "update" | "fail" = "select";
  let values: Row = {};
  let single = false;

  const execute = () => {
    const matches = (row: Row) => filters.every((filter) => row[filter.column] === filter.value);
    if (mode === "fail") return { data: null, error: { message: "insert failed" } };
    if (mode === "insert") {
      rows.push({ id: crypto.randomUUID(), created_at: "2026-12-08T00:00:01.000Z", ...values });
      return { data: null, error: null };
    }
    if (mode === "update") {
      const hit = rows.filter(matches);
      for (const row of hit) Object.assign(row, values);
      return { data: single ? (hit[0] ?? null) : hit, error: null };
    }
    const hit = rows.filter(matches);
    return { data: single ? (hit[0] ?? null) : hit, error: null };
  };

  const builder = {
    insert(next: Row) {
      values = next;
      mode = failInsert ? "fail" : "insert";
      return builder;
    },
    update(next: Row) {
      values = next;
      mode = "update";
      return builder;
    },
    select() {
      return builder;
    },
    eq(column: string, value: unknown) {
      filters.push({ column, value });
      return builder;
    },
    order() {
      return builder;
    },
    maybeSingle() {
      single = true;
      return Promise.resolve(execute());
    },
    then(
      resolve: (value: { data: unknown; error: { message: string } | null }) => unknown,
      reject?: (reason: unknown) => unknown,
    ) {
      return Promise.resolve(execute()).then(resolve, reject);
    },
  };
  return builder;
}

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => undefined, set: () => undefined }),
  headers: async () => new Headers(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  updateTag: vi.fn(),
}));

vi.mock("@/lib/cart/store", () => ({
  resolveCart: vi.fn(async () => ({
    lines: [
      {
        variantId: "var-1",
        quantity: 1,
        sku: "YARA-50",
        label: "50 ml",
        productId: "prod-1",
        productName: "Yara",
        productSlug: "yara",
        imageUrl: "",
        imageAlt: "",
        unitMinor: 48000,
        lineMinor: 48000,
        stock: 4,
        available: 4,
        maxQuantity: 4,
      },
    ],
    subtotalMinor: 48000,
    currencyCode: "GHS",
    itemCount: 1,
  })),
  clearCart: vi.fn(async () => undefined),
}));

vi.mock("@/lib/catalog/queries", () => ({
  getStoreSettings: vi.fn(async () => ({
    currencyCode: "GHS",
    deliveryMethods: [{ id: "accra", label: "Greater Accra delivery", amountMinor: 0, description: "Quoted" }],
  })),
  getVariantById: vi.fn(async () => ({
    product: { name: "Yara" },
    variant: { visible: true, priceMinor: 48000, trackStock: false, stockQuantity: 4, label: "50 ml" },
  })),
  setDemoStock: vi.fn(),
}));

vi.mock("@/lib/env", () => ({
  env: {},
  isSupabaseConfigured: () => false,
  isSupabaseAdminConfigured: () => true,
}));

vi.mock("@/lib/supabase/admin", () => ({
  createServiceClient: () => ({
    from(table: string) {
      const rows = tables[table] ?? (tables[table] = []);
      return query(rows, table === "payments" && failPaymentInsert);
    },
    rpc(name: string) {
      if (name === "checkout_create_order") {
        tables.orders.push({ ...orderRow, order_status: "open", fulfillment_status: "new" });
        return Promise.resolve({ data: "order-1", error: null });
      }
      return Promise.resolve({ data: null, error: null });
    },
  }),
}));

const { createPendingOrder } = await import("@/lib/orders/store");

describe("createPendingOrder", () => {
  beforeEach(() => {
    failPaymentInsert = false;
    tables = { orders: [], payments: [], order_items: [], order_events: [] };
  });

  it("cancels the order when the payment row cannot be created", async () => {
    failPaymentInsert = true;
    await expect(createPendingOrder(checkout, null)).rejects.toThrow("We couldn't start your payment. Please try again.");
    expect(tables.orders[0]?.order_status).toBe("cancelled");
    expect(tables.orders[0]?.fulfillment_status).toBe("cancelled");
  });

  it("returns the order number and payment reference without cancelling", async () => {
    const order = await createPendingOrder(checkout, null);
    expect(order.orderNumber).toBe("ELF-TEST1");
    expect(order.paystackReference).toMatch(/^elf_/);
    expect(tables.payments[0]?.provider_reference).toBe(order.paystackReference);
    expect(tables.orders[0]?.order_status).toBe("open");
    expect(tables.orders.some((row) => row.order_status === "cancelled")).toBe(false);
  });

  it("refuses a cart quantity above 6", async () => {
    const { resolveCart } = await import("@/lib/cart/store");
    vi.mocked(resolveCart).mockResolvedValueOnce({
      lines: [
        {
          variantId: "var-1",
          quantity: 7,
          sku: "YARA-50",
          label: "50 ml",
          productId: "prod-1",
          productName: "Yara",
          productSlug: "yara",
          imageUrl: "",
          imageAlt: "",
          unitMinor: 48000,
          lineMinor: 336000,
          stock: 4,
          available: 4,
          maxQuantity: 4,
        },
      ],
      subtotalMinor: 336000,
      currencyCode: "GHS",
      itemCount: 7,
    });
    await expect(createPendingOrder(checkout, null)).rejects.toThrow(/up to 6/);
    expect(tables.payments).toHaveLength(0);
  });

  it("refuses a database price under GH₵50", async () => {
    const { getVariantById } = await import("@/lib/catalog/queries");
    vi.mocked(getVariantById).mockResolvedValueOnce({
      product: { name: "Club de Nuit Intense Man" },
      variant: { visible: true, priceMinor: 500, trackStock: false, stockQuantity: 1, label: "50 ml" },
    } as Awaited<ReturnType<typeof getVariantById>>);
    await expect(createPendingOrder(checkout, null)).rejects.toThrow(/GH₵50\.00/);
    expect(tables.payments).toHaveLength(0);
  });
});
