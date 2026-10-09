import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { describeNeed, parseNeed, rankWithFallback, type FinderRow } from "./finder-match";

// A realistic stand-in for the shop: every Apple model in the catalogue files, in both conditions and every
// storage size, priced from Apple's US price, with only a handful of items "on the shelf".
const load = (f: string) =>
  JSON.parse(readFileSync(new URL(`../../catalogue/${f}`, import.meta.url), "utf8"));
type M = {
  name: string;
  slug: string;
  line: string;
  series: string;
  year: number;
  storages_gb?: number[];
  colors?: string[];
  us_launch_price_usd?: number;
  chip?: string;
};
const models: M[] = [
  ...load("apple-iphones.json").models,
  ...load("apple-other-lines.json").models,
];
const IN_STOCK = new Set([
  "iphone-15",
  "iphone-15-pro",
  "iphone-17-pro",
  "iphone-13",
  "iphone-14-pro-max",
]);

const rows: FinderRow[] = [];
for (const m of models) {
  const gbs = m.storages_gb?.length ? m.storages_gb : [0];
  for (const cond of ["new", "used"] as const) {
    gbs.forEach((gb, i) => {
      const usd = (m.us_launch_price_usd ?? 300) + i * 100;
      const age = 2026 - m.year;
      const price = Math.round(usd * 16 * (cond === "used" ? Math.max(0.35, 0.8 - age * 0.08) : 1));
      const series = m.line === "iPhone" ? m.series : m.line;
      rows.push({
        variantId: `${m.slug}-${cond}-${gb}`,
        deviceName: m.name,
        seriesName: series,
        seriesSlug: series.toLowerCase().replace(/ /g, "-"),
        deviceSlug: m.slug,
        condition: cond,
        storage: gb ? (gb >= 1024 ? `${gb / 1024}TB` : `${gb}GB`) : null,
        storageGb: gb || null,
        sim: null,
        colour: m.colors?.[0] ?? null,
        priceGhs: price,
        imageUrl: null,
        year: m.year,
        chip: m.chip ?? null,
        inStock: IN_STOCK.has(m.slug) && cond === "used",
      });
    });
  }
}

const top = (q: string, limit = 3) => rankWithFallback(rows, parseNeed(q), limit);
const names = (q: string) => top(q).picks.map((p) => p.row.deviceName);

describe("the catalogue stand-in", () => {
  it("is big enough to mean something", () => {
    expect(rows.length).toBeGreaterThan(500);
  });
});

describe("named models", () => {
  const first: [string, string][] = [
    ["iphone 15 pro max 256gb", "iPhone 15 Pro Max"],
    ["15 promax", "iPhone 15 Pro Max"],
    ["iPhone 15 Pro", "iPhone 15 Pro"],
    ["iphone 15", "iPhone 15"],
    ["iPhone 16e", "iPhone 16e"],
    ["iphone 16", "iPhone 16"],
    ["iphone 17 pro max", "iPhone 17 Pro Max"],
    ["iphone 18 pro", "iPhone 18 Pro"],
    ["iphone 12 mini", "iPhone 12 mini"],
    ["iphone se 3", "iPhone SE (3rd generation)"],
    ["ipad mini", "iPad mini (A17 Pro)"],
    ["airpods pro 2", "AirPods Pro 2 (USB-C)"],
    ["apple watch ultra 2", "Apple Watch Ultra 2"],
    ["apple watch series 9", "Apple Watch Series 9"],
    ["watch se 3", "Apple Watch SE 3"],
  ];
  it.each(first)("'%s' puts %s first", (q, name) => {
    expect(names(q)[0]).toBe(name);
  });

  it("does not offer a Pro when a plain model was asked for, or the reverse", () => {
    expect(names("iphone 15").every((n) => /^iPhone 15( Plus)?$/.test(n))).toBe(true);
    const pro = names("iphone 14 pro");
    expect(pro[0]).toBe("iPhone 14 Pro");
    expect(pro).not.toContain("iPhone 14");
  });

  it("keeps iPhone 16e and iPhone 16 apart", () => {
    expect(names("iphone 16e").every((n) => n === "iPhone 16e")).toBe(true);
    expect(names("iphone 16")).not.toContain("iPhone 16e");
  });

  it("finds MacBooks by chip and size", () => {
    expect(names("macbook air m2")[0]).toMatch(/MacBook Air .*\(M2\)/);
    expect(names("macbook pro 16")[0]).toMatch(/MacBook Pro 16-inch/);
    expect(names("macbook air 15 inch m3")[0]).toBe("MacBook Air 15-inch (M3)");
    expect(names("laptop m4").every((n) => /M4/.test(n))).toBe(true);
  });

  it("finds iPads by name and generation", () => {
    expect(names("ipad pro 11")[0]).toMatch(/^iPad Pro 11-inch/);
    expect(names("ipad air m3")[0]).toMatch(/^iPad Air .*\(M3\)/);
    expect(names("ipad 10")[0]).toBe("iPad (10th generation)");
  });

  it("a named model returns different storage sizes, not three copies of one", () => {
    const p = top("iphone 15 pro max").picks;
    expect(new Set(p.map((x) => `${x.row.condition}/${x.row.storageGb}`)).size).toBe(p.length);
  });
});

describe("storage, condition and budget together", () => {
  it("honours storage", () => {
    expect(top("iphone 15 pro max 512gb").picks[0]!.row.storageGb).toBe(512);
    expect(top("ipad pro 1tb").picks[0]!.row.storageGb).toBe(1024);
  });

  it("never breaks condition or budget", () => {
    for (const q of [
      "uk used iphone 13 under 5000",
      "used phone below 4000",
      "brand new iphone 17 pro",
      "new phone under GHS 12,000",
      "iphone 14 between 4000 and 9000",
    ]) {
      const need = parseNeed(q);
      const { picks, relaxed } = top(q);
      expect(relaxed, q).toBeNull();
      for (const { row } of picks) {
        if (need.condition) expect(row.condition, q).toBe(need.condition);
        if (need.maxBudget) expect(row.priceGhs, q).toBeLessThanOrEqual(need.maxBudget);
        if (need.minBudget) expect(row.priceGhs, q).toBeGreaterThanOrEqual(need.minBudget);
      }
    }
  });

  it("reads '7k' and a range that sits next to model numbers", () => {
    expect(parseNeed("iphone 14 pro max 256gb uk used 7k").maxBudget).toBe(7000);
    expect(parseNeed("iphone 13 to 15 under 5000").maxBudget).toBe(5000);
    expect(parseNeed("iphone 13 to 15 under 5000").modelNumber).toBe("13");
    expect(parseNeed("max budget 8000 phone").maxBudget).toBe(8000);
    expect(parseNeed("max budget 8000 phone").variants).toEqual([]);
    expect(parseNeed("5000-8000 phone").minBudget).toBe(5000);
  });

  it("prefers what is on the shelf", () => {
    const p = top("iphone 15 pro").picks;
    expect(p[0]!.row.inStock).toBe(true);
    expect(p[0]!.row.condition).toBe("used");
  });

  it("falls back, and says what it loosened", () => {
    const tooCheap = top("iphone 17 pro max under 2000");
    expect(tooCheap.relaxed).toBe("budget");
    expect(tooCheap.picks[0]!.row.deviceName).toBe("iPhone 17 Pro Max");
    const unknown = top("iphone 99");
    expect(unknown.relaxed).toBe("model");
    expect(unknown.picks.length).toBeGreaterThan(0);
  });
});

describe("plain-language needs still work", () => {
  it("camera phones under budget stay in budget and on the shelf first", () => {
    const p = top("phone with a great camera under 8000, UK used").picks;
    expect(p.length).toBeGreaterThan(0);
    expect(p.every((x) => x.row.priceGhs <= 8000 && x.row.condition === "used")).toBe(true);
    expect(p[0]!.row.inStock).toBe(true);
  });

  it("with everything on the shelf, a camera ask leans Pro and a battery ask leans Plus/Max", () => {
    const shelf = rows.map((r) => ({ ...r, inStock: true }));
    const cam = rankWithFallback(shelf, parseNeed("phone with a great camera under 9000, UK used"));
    expect(cam.picks[0]!.row.deviceName).toMatch(/Pro/);
    const bat = rankWithFallback(
      shelf,
      parseNeed("phone with long lasting battery under 9000, UK used"),
    );
    expect(bat.picks[0]!.row.deviceName).toMatch(/Plus|Max/);
  });

  it("student laptop leans MacBook Air", () => {
    expect(names("laptop for university, light, long battery")[0]).toMatch(/MacBook Air/);
  });

  it("categories stay separate", () => {
    expect(names("earbuds").every((n) => /AirPods/.test(n))).toBe(true);
    expect(names("a watch").every((n) => /Watch/.test(n))).toBe(true);
    expect(names("tablet").every((n) => /iPad/.test(n))).toBe(true);
  });

  it("nonsense still answers instead of crashing", () => {
    for (const q of ["???", "asdf qwer", "i have 2 kids and 3 cats", "😀 phone", "x".repeat(600)]) {
      expect(() => top(q)).not.toThrow();
    }
  });
});

describe("what we understood", () => {
  it.each([
    ["airpods pro 2", ["AirPods Pro 2"]],
    ["macbook air m2", ["MacBook Air M2"]],
    ["watch ultra 2", ["Apple Watch Ultra 2"]],
    ["a laptop under 9000", ["Laptop", "Under GH₵9,000"]],
  ])("'%s'", (q, chips) => {
    expect(describeNeed(parseNeed(q as string))).toEqual(chips);
  });

  it("lists the things it picked up, in plain words", () => {
    expect(describeNeed(parseNeed("uk used iphone 15 pro max 256gb under 7k"))).toEqual([
      "iPhone 15 Pro Max",
      "256GB",
      "Under GH₵7,000",
      "UK used",
    ]);
  });
});

describe("messy typing", () => {
  const same: [string, string][] = [
    ["iphne 15 pro", "iPhone 15 Pro"],
    ["iphone15pro", "iPhone 15 Pro"],
    ["iPhone 15 Pro-Max", "iPhone 15 Pro Max"],
    ["ifone 14 pro max", "iPhone 14 Pro Max"],
    ["IPHONE 13 MINI", "iPhone 13 mini"],
    ["macbok air m2", "MacBook Air"],
    ["air pods pro 2", "AirPods Pro 2 (USB-C)"],
    ["  iphone   17   pro  ", "iPhone 17 Pro"],
    ["i phone 13", "iPhone 13"],
  ];
  it.each(same)("'%s' finds %s", (q, name) => {
    expect(names(q)[0]!.startsWith(name.split(" ").slice(0, 3).join(" "))).toBe(true);
  });
});
