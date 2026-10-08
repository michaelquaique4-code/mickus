import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * A small in-memory stand-in for Supabase: enough query-builder to run createCheckout / verifyPayment,
 * recording every write so tests can assert on what would have been saved.
 */
type Row = Record<string, unknown>;
const db: {
  tables: Record<string, Row[]>;
  log: { op: string; table: string; data?: unknown }[];
  rpc: unknown[];
  failInsertOnce: string | null;
} = {
  tables: {},
  log: [],
  rpc: [],
  failInsertOnce: null,
};

function builder(table: string) {
  const filters: ((r: Row) => boolean)[] = [];
  let op: "select" | "insert" | "update" | "delete" = "select";
  let payload: Row | Row[] | undefined;
  let single = false;
  const api: Record<string, unknown> = {};
  const rows = () => (db.tables[table] ??= []);

  const run = () => {
    if (op === "insert") {
      const list = (Array.isArray(payload) ? payload : [payload!]) as Row[];
      if (db.failInsertOnce === table) {
        db.failInsertOnce = null;
        return { data: null, error: { code: "23505" } };
      }
      const inserted = list.map((r) => ({ id: `${table}-${rows().length + 1}`, ...r }));
      rows().push(...inserted);
      db.log.push({ op: "insert", table, data: list });
      return { data: single ? inserted[0] : inserted, error: null };
    }
    const hits = rows().filter((r) => filters.every((f) => f(r)));
    if (op === "update") {
      for (const r of hits) Object.assign(r, payload);
      db.log.push({ op: "update", table, data: payload });
      return { data: hits, error: null };
    }
    if (op === "delete") {
      db.tables[table] = rows().filter((r) => !hits.includes(r));
      db.log.push({ op: "delete", table });
      return { data: hits, error: null };
    }
    return { data: single ? (hits[0] ?? null) : hits, error: null };
  };

  Object.assign(api, {
    select: () => api,
    insert: (p: Row | Row[]) => ((op = "insert"), (payload = p), api),
    update: (p: Row) => ((op = "update"), (payload = p), api),
    delete: () => ((op = "delete"), api),
    eq: (c: string, v: unknown) => (filters.push((r) => r[c] === v), api),
    neq: (c: string, v: unknown) => (filters.push((r) => r[c] !== v), api),
    in: (c: string, vs: unknown[]) => (filters.push((r) => vs.includes(r[c])), api),
    order: () => api,
    limit: () => api,
    single: () => ((single = true), Promise.resolve(run())),
    maybeSingle: () => ((single = true), Promise.resolve(run())),
    then: (res: (v: unknown) => unknown) => Promise.resolve(run()).then(res),
  });
  return api;
}

const fakeClient = {
  from: (t: string) => builder(t),
  rpc: (name: string, args: unknown) => (
    db.rpc.push({ name, args }),
    Promise.resolve({ error: null })
  ),
};

vi.mock("@supabase/supabase-js", () => ({ createClient: () => fakeClient }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: fakeClient }));
vi.mock("./rate-limit.server", () => ({ requestOrigin: () => "https://shop.example" }));

const paystack = vi.fn();
vi.stubGlobal("fetch", (url: string, init?: RequestInit) => paystack(url, init));
const reply = (body: unknown, ok = true) =>
  Promise.resolve({ ok, json: () => Promise.resolve(body) });

const VARIANT = "11111111-1111-4111-8111-111111111111";
const CUSTOMER = {
  name: "Ama",
  email: "ama@example.com",
  phone: "0244000000",
  address: "12 Oak St",
  city: "Accra",
  notes: "",
};

function seed(stock = 3, active = true) {
  db.tables = {
    variants: [
      {
        id: VARIANT,
        device_id: "d1",
        condition: "used",
        storage_label: "128GB",
        sim_type: null,
        model_variant: null,
        price_ghs: 5000,
        stock_quantity: stock,
        unlimited_stock: false,
        is_active: active,
      },
    ],
    devices: [{ id: "d1", name: "iPhone 15", slug: "iphone-15", series_id: "s1" }],
    series: [{ id: "s1", slug: "iphone-15" }],
    product_images: [],
    orders: [],
    order_items: [],
  };
}

async function load() {
  vi.resetModules();
  return import("./catalog.server");
}

beforeEach(() => {
  db.log = [];
  db.rpc = [];
  db.failInsertOnce = null;
  paystack.mockReset();
  process.env["PAYSTACK_SECRET_KEY"] = "sk_test";
  seed();
});

describe("createCheckout", () => {
  it("charges items plus the delivery fee, and sends Paystack the same total", async () => {
    paystack.mockReturnValue(
      reply({
        status: true,
        data: { authorization_url: "https://paystack/pay", reference: "ref-1" },
      }),
    );
    const { createCheckout } = await load();
    const { DELIVERY_FEE_GHS } = await import("./catalog-types");

    const out = await createCheckout({
      customer: CUSTOMER,
      lines: [{ variantId: VARIANT, qty: 2 }],
      origin: "https://evil.example",
    });

    const expected = 5000 * 2 + DELIVERY_FEE_GHS;
    expect(db.tables["orders"]![0]!["total_ghs"]).toBe(expected);
    const body = JSON.parse(String((paystack.mock.calls[0]![1] as RequestInit).body));
    expect(body.amount).toBe(expected * 100);
    expect(body.currency).toBe("GHS");
    // The return address comes from the server, never from the browser-supplied origin.
    expect(body.callback_url).toBe("https://shop.example/checkout/callback");
    expect(out.authorizationUrl).toBe("https://paystack/pay");
    expect(out.reference).toBe("ref-1");
  });

  it("refuses more than is in stock instead of silently charging for less", async () => {
    seed(1);
    const { createCheckout } = await load();
    await expect(
      createCheckout({
        customer: CUSTOMER,
        lines: [{ variantId: VARIANT, qty: 2 }],
        origin: "https://x.example",
      }),
    ).rejects.toThrow(/Only 1 of iPhone 15 left/);
    expect(db.tables["orders"]).toHaveLength(0);
  });

  it("refuses items that are no longer sold", async () => {
    seed(3, false);
    const { createCheckout } = await load();
    await expect(
      createCheckout({
        customer: CUSTOMER,
        lines: [{ variantId: VARIANT, qty: 1 }],
        origin: "https://x.example",
      }),
    ).rejects.toThrow(/no longer available/);
  });

  it("retries when an order number collides", async () => {
    paystack.mockReturnValue(
      reply({ status: true, data: { authorization_url: "u", reference: "r" } }),
    );
    db.failInsertOnce = "orders";
    const { createCheckout } = await load();
    await createCheckout({
      customer: CUSTOMER,
      lines: [{ variantId: VARIANT, qty: 1 }],
      origin: "https://x.example",
    });
    expect(db.tables["orders"]).toHaveLength(1);
  });

  it("marks the order failed when Paystack will not start the payment", async () => {
    paystack.mockReturnValue(reply({ status: false }, false));
    const { createCheckout } = await load();
    await expect(
      createCheckout({
        customer: CUSTOMER,
        lines: [{ variantId: VARIANT, qty: 1 }],
        origin: "https://x.example",
      }),
    ).rejects.toThrow(/Payment could not be started/);
    expect(db.tables["orders"]![0]!["payment_status"]).toBe("failed");
  });
});

describe("verifyPayment", () => {
  const order = (over: Row = {}) => ({
    id: "o1",
    order_number: "MT-1",
    status: "pending",
    payment_status: "pending",
    total_ghs: 5060,
    customer_name: "Ama",
    email: "ama@example.com",
    stock_applied: false,
    paystack_reference: "ref-1",
    ...over,
  });
  const seedOrder = (over: Row = {}) => {
    db.tables["orders"] = [order(over)];
    db.tables["order_items"] = [
      {
        order_id: "o1",
        device_name: "iPhone 15",
        options_label: null,
        quantity: 1,
        price_at_purchase: 5000,
      },
    ];
  };

  it("marks a correct payment paid and takes the stock once", async () => {
    seedOrder();
    paystack.mockReturnValue(
      reply({ status: true, data: { status: "success", amount: 506000, currency: "GHS" } }),
    );
    const { verifyPayment } = await load();
    const r = await verifyPayment("ref-1");
    expect(r?.paymentStatus).toBe("paid");
    expect(db.tables["orders"]![0]!["payment_status"]).toBe("paid");
    expect(db.rpc).toHaveLength(1);
  });

  it("rejects a payment for the wrong amount", async () => {
    seedOrder();
    paystack.mockReturnValue(
      reply({ status: true, data: { status: "success", amount: 100, currency: "GHS" } }),
    );
    const { verifyPayment } = await load();
    const r = await verifyPayment("ref-1");
    expect(r?.paymentStatus).toBe("failed");
    expect(db.rpc).toHaveLength(0);
  });

  it("rejects a payment in the wrong currency", async () => {
    seedOrder();
    paystack.mockReturnValue(
      reply({ status: true, data: { status: "success", amount: 506000, currency: "USD" } }),
    );
    const { verifyPayment } = await load();
    expect((await verifyPayment("ref-1"))?.paymentStatus).toBe("failed");
  });

  it("leaves an abandoned payment pending so the customer can still pay", async () => {
    seedOrder();
    paystack.mockReturnValue(reply({ status: true, data: { status: "abandoned" } }));
    const { verifyPayment } = await load();
    const r = await verifyPayment("ref-1");
    expect(r?.paymentStatus).toBe("pending");
    expect(db.tables["orders"]![0]!["payment_status"]).toBe("pending");
  });

  it("fails an order Paystack says failed", async () => {
    seedOrder();
    paystack.mockReturnValue(reply({ status: true, data: { status: "failed" } }));
    const { verifyPayment } = await load();
    expect((await verifyPayment("ref-1"))?.paymentStatus).toBe("failed");
  });

  it("does not take stock twice when asked again (webhook + callback page)", async () => {
    seedOrder({ payment_status: "paid", stock_applied: true });
    paystack.mockReturnValue(
      reply({ status: true, data: { status: "success", amount: 506000, currency: "GHS" } }),
    );
    const { verifyPayment } = await load();
    const r = await verifyPayment("ref-1");
    expect(r?.paymentStatus).toBe("paid");
    expect(db.rpc).toHaveLength(0);
  });

  it("returns null for a reference it has never seen", async () => {
    seedOrder();
    const { verifyPayment } = await load();
    expect(await verifyPayment("nope")).toBeNull();
  });
});
