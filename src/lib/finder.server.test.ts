import { beforeEach, describe, expect, it, vi } from "vitest";

// A tiny in-memory stand-in for the Supabase tables the finder reads.
const tables: Record<string, unknown[]> = {
  devices: [
    {
      id: "d1",
      name: "iPhone 15",
      slug: "iphone-15",
      series_id: "s15",
      spec_sheet: [
        { label: "Released", value: "Sep 2023" },
        { label: "Chip", value: "A16 Bionic" },
      ],
    },
    {
      id: "d2",
      name: "iPhone 15 Pro",
      slug: "iphone-15-pro",
      series_id: "s15",
      spec_sheet: [{ label: "Released", value: "Sep 2023" }],
    },
    {
      id: "d3",
      name: "iPhone 18 Pro",
      slug: "iphone-18-pro",
      series_id: "s18",
      spec_sheet: [{ label: "Released", value: "Sep 2026" }],
    },
  ],
  series: [
    { id: "s15", name: "iPhone 15", slug: "iphone-15" },
    { id: "s18", name: "iPhone 18", slug: "iphone-18" },
  ],
  variants: [
    {
      id: "v1",
      device_id: "d1",
      condition: "used",
      storage_label: "128GB",
      storage_gb: 128,
      sim_type: null,
      model_variant: null,
      price_ghs: 5700,
      stock_quantity: 2,
      unlimited_stock: false,
    },
    {
      id: "v2",
      device_id: "d2",
      condition: "used",
      storage_label: "128GB",
      storage_gb: 128,
      sim_type: null,
      model_variant: null,
      price_ghs: 7200,
      stock_quantity: 1,
      unlimited_stock: false,
    },
    {
      id: "v3",
      device_id: "d3",
      condition: "new",
      storage_label: "256GB",
      storage_gb: 256,
      sim_type: "esim",
      model_variant: "Burgundy",
      price_ghs: 18300,
      stock_quantity: 1,
      unlimited_stock: false,
    },
    {
      id: "v4",
      device_id: "d3",
      condition: "new",
      storage_label: "512GB",
      storage_gb: 512,
      sim_type: "esim",
      model_variant: "Black",
      price_ghs: 22000,
      stock_quantity: 0,
      unlimited_stock: false,
    },
  ],
  product_images: [
    { device_id: "d1", image_url: "/catalogue/apple/iphone-15.webp", sort_order: 0 },
  ],
};

vi.mock("@/integrations/supabase/client.server", () => {
  const chain = (rows: unknown[]) => {
    const q: Record<string, unknown> = {};
    for (const m of ["eq", "order", "limit"]) q[m] = () => q;
    q.then = (resolve: (v: unknown) => unknown) => resolve({ data: rows });
    return q;
  };
  return { supabaseAdmin: { from: (t: string) => ({ select: () => chain(tables[t] ?? []) }) } };
});

const streamText = vi.fn();
vi.mock("ai", () => ({ streamText: (...a: unknown[]) => streamText(...a) }));
vi.mock("@ai-sdk/openai", () => ({ createOpenAI: () => ({ responses: (m: string) => m }) }));

async function run(need: string) {
  vi.resetModules();
  const { recommendProducts } = await import("./finder.server");
  return recommendProducts(need);
}

describe("recommendProducts", () => {
  beforeEach(() => {
    streamText.mockReset();
    delete process.env["LOVABLE_API_KEY"];
  });

  it("answers from the rules when there is no AI key", async () => {
    const r = await run("a UK used phone under 6000");
    expect(r.source).toBe("basic");
    expect(r.error).toBeNull();
    expect(r.picks.map((p) => p.deviceName)).toEqual(["iPhone 15"]);
    expect(r.picks[0]!.priceGhs).toBeLessThanOrEqual(6000);
    expect(streamText).not.toHaveBeenCalled();
  });

  it("puts what is on the shelf first and flags what is not", async () => {
    const r = await run("brand new iphone");
    expect(r.picks.map((p) => p.variantId)).toEqual(["v3"]); // one pick per model
    expect(r.picks[0]!.inStock).toBe(true);
    expect(r.picks[0]!.storage).toBe("Burgundy · 256GB · eSIM");
    expect(r.summary).toMatch(/in stock/i);
  });

  it("finds a named model and storage even when it is not in stock", async () => {
    const r = await run("iphone 18 pro 512gb");
    expect(r.picks.map((p) => p.variantId)).toEqual(["v4", "v3"]); // asked 512GB: that first, the shelf one next
    expect(r.picks[0]!.inStock).toBe(false);
    expect(r.picks[1]!.inStock).toBe(true);
    expect(r.understood).toContain("512GB");
  });

  it("never lets the AI break the budget", async () => {
    process.env["LOVABLE_API_KEY"] = "test";
    streamText.mockReturnValue({
      text: Promise.resolve('{"summary":"x","picks":[{"n":1,"reason":"y"}]}'),
    });
    const r = await run("phone under 6000");
    expect(r.picks.every((p) => p.priceGhs <= 6000)).toBe(true);
  });

  it("falls back to the rules, without an error, when the AI fails", async () => {
    process.env["LOVABLE_API_KEY"] = "test";
    streamText.mockImplementation(() => {
      throw Object.assign(new Error("payment required"), { statusCode: 402 });
    });
    const r = await run("phone under 8000");
    expect(r.source).toBe("basic");
    expect(r.error).toBeNull();
    expect(r.picks.length).toBeGreaterThan(0);
    expect(r.note).toContain("busy");
  });

  it("maps the AI's choices back to real stock and ignores invented lines", async () => {
    process.env["LOVABLE_API_KEY"] = "test";
    streamText.mockReturnValue({
      text: Promise.resolve(
        'Sure! {"summary":"Two good options.","picks":[{"n":1,"reason":"Great value."},{"n":99,"reason":"made up"},{"n":1,"reason":"dupe"}]}',
      ),
    });
    const r = await run("phone under 8000");
    expect(r.source).toBe("ai");
    expect(r.picks).toHaveLength(1);
    expect(r.picks[0]!.reason).toBe("Great value.");
    expect(r.summary).toBe("Two good options.");
  });

  it("says so when nothing fits", async () => {
    const r = await run("a laptop under 1000");
    expect(r.picks).toEqual([]);
    expect(r.summary).toMatch(/couldn't find/i);
  });
});
