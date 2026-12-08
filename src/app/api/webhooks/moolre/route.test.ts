import { beforeEach, describe, expect, it, vi } from "vitest";

type Row = Record<string, unknown>;

const stock: { variantId: string; change: number }[] = [];
let tables: Record<string, Row[]> = {};
let liveAmount = "480.00";

function freshTables(): Record<string, Row[]> {
  return {
    orders: [
      {
        id: "order-1",
        order_number: "ELF-PAID",
        user_id: null,
        email: "ama@example.com",
        full_name: "Ama Mensah",
        phone: "0240000000",
        region: "Greater Accra",
        locality: "East Legon",
        address_line: "12 Boundary Road",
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
      },
    ],
    payments: [
      {
        id: "pay-1",
        order_id: "order-1",
        provider: "moolre",
        provider_reference: "elf_ref",
        amount_minor: 48000,
        currency_code: "GHS",
        status: "pending",
        method: null,
        note: null,
        link_url: null,
        created_at: "2026-12-08T00:00:00.000Z",
      },
    ],
    order_items: [
      {
        order_id: "order-1",
        product_name: "Yara",
        sku: "YARA-50",
        variant_label: "50 ml",
        quantity: 1,
        unit_price_minor: 48000,
        product_id: "prod-1",
        variant_id: "var-1",
      },
    ],
    order_events: [],
  };
}

function query(rows: Row[]) {
  const filters: { column: string; value: unknown }[] = [];
  let mode: "select" | "insert" | "update" = "select";
  let values: Row = {};
  let single = false;

  const execute = () => {
    const matches = (row: Row) => filters.every((filter) => row[filter.column] === filter.value);
    if (mode === "insert") {
      rows.push({ id: crypto.randomUUID(), created_at: "2026-12-08T00:00:02.000Z", ...values });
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
      mode = "insert";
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
      resolve: (value: { data: unknown; error: null }) => unknown,
      reject?: (reason: unknown) => unknown,
    ) {
      return Promise.resolve(execute()).then(resolve, reject);
    },
  };
  return builder;
}

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  updateTag: vi.fn(),
  unstable_cache: (fn: unknown) => fn,
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => undefined, set: () => undefined }),
  headers: async () => new Headers(),
}));

vi.mock("@/lib/env", () => ({
  env: {
    siteUrl: "https://ellzluxefragranz.com",
    moolreApiUser: "moolre-user",
    moolrePublicKey: "moolre-public",
    moolreAccountNumber: "acct-1",
    moolreCallbackSecret: "callback-secret",
  },
  isSupabaseConfigured: () => true,
  isSupabaseAdminConfigured: () => true,
}));

vi.mock("@/lib/supabase/admin", () => ({
  createServiceClient: () => ({
    from(table: string) {
      const rows = tables[table] ?? (tables[table] = []);
      return query(rows);
    },
    rpc(name: string, args: Record<string, unknown>) {
      if (name === "adjust_stock") {
        stock.push({ variantId: String(args.p_variant_id), change: Number(args.p_change) });
      }
      return Promise.resolve({ data: null, error: null });
    },
  }),
}));

const { POST } = await import("@/app/api/webhooks/moolre/route");

function callback(secret?: string) {
  return new Request("https://ellzluxefragranz.com/api/webhooks/moolre", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      status: 1,
      code: "P01",
      data: {
        txstatus: 1,
        ...(secret ? { secret } : {}),
        externalref: "elf_ref",
        transactionid: "tx-1",
        amount: "480.00",
        payernetwork: "MTN",
      },
    }),
  });
}

describe("Moolre webhook", () => {
  beforeEach(() => {
    stock.length = 0;
    tables = freshTables();
    liveAmount = "480.00";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({
          status: 1,
          data: { txstatus: 1, amount: liveAmount, transactionid: "tx-1", externalref: "elf_ref" },
        }),
      ),
    );
  });

  it("rejects a bad or missing signature and does not mark the order paid", async () => {
    const missing = await POST(callback());
    const wrong = await POST(callback("other-secret"));
    expect(missing.status).toBe(401);
    expect(wrong.status).toBe(401);
    expect(tables.orders[0]?.payment_status).toBe("pending");
    expect(tables.payments[0]?.status).toBe("pending");
    expect(stock).toEqual([]);
  });

  it("rejects a matching signature when the amount does not match the order", async () => {
    liveAmount = "1.00";
    const response = await POST(callback("callback-secret"));
    expect(response.status).toBe(400);
    expect(tables.orders[0]?.payment_status).toBe("pending");
    expect(tables.payments[0]?.status).toBe("pending");
    expect(stock).toEqual([]);
  });

  it("marks a matching payment paid and deducts stock once", async () => {
    const response = await POST(callback("callback-secret"));
    expect(response.status).toBe(200);
    expect(tables.orders[0]?.payment_status).toBe("paid");
    expect(tables.payments[0]?.status).toBe("paid");
    expect(stock).toEqual([{ variantId: "var-1", change: -1 }]);
  });

  it("does not deduct stock again when the same event is sent twice", async () => {
    expect((await POST(callback("callback-secret"))).status).toBe(200);
    expect((await POST(callback("callback-secret"))).status).toBe(200);
    expect(stock).toEqual([{ variantId: "var-1", change: -1 }]);
    expect(tables.orders[0]?.stock_applied).toBe(true);
  });
});
