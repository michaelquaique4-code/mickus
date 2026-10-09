import { describe, expect, it } from "vitest";
import {
  filterByNeed,
  parseNeed,
  rankBasic,
  rankWithFallback,
  shortlistForAi,
  type FinderRow,
} from "./finder-match";

const row = (over: Partial<FinderRow>): FinderRow => ({
  variantId: "v",
  deviceName: "iPhone 15",
  seriesName: "iPhone 15",
  seriesSlug: "iphone-15",
  deviceSlug: "iphone-15",
  condition: "used",
  storage: "128GB",
  storageGb: 128,
  sim: null,
  colour: null,
  priceGhs: 5700,
  imageUrl: null,
  year: 2023,
  chip: "A16 Bionic",
  inStock: true,
  ...over,
});

describe("parseNeed", () => {
  it("reads a budget ceiling in several spellings", () => {
    expect(parseNeed("a phone under GHS 6,000").maxBudget).toBe(6000);
    expect(parseNeed("budget of 5k").maxBudget).toBe(5000);
    expect(parseNeed("max GH₵8 500 please").maxBudget).toBe(8500);
    expect(parseNeed("less than 4000").maxBudget).toBe(4000);
  });

  it("reads ranges and 'around'", () => {
    const r = parseNeed("between 3000 and 5000");
    expect([r.minBudget, r.maxBudget]).toEqual([3000, 5000]);
    const a = parseNeed("around 10000");
    expect([a.minBudget, a.maxBudget]).toEqual([8000, 12000]);
  });

  it("does not mistake a model number for a price", () => {
    expect(parseNeed("iPhone 15 Pro").maxBudget).toBeNull();
    expect(parseNeed("under 128").maxBudget).toBeNull();
  });

  it("reads condition and category", () => {
    expect(parseNeed("UK used iphone").condition).toBe("used");
    expect(parseNeed("brand new laptop").condition).toBe("new");
    expect(parseNeed("new or used is fine").condition).toBeNull();
    expect(parseNeed("a laptop for university").categories).toEqual(["laptop"]);
    expect(parseNeed("airpods and a watch").categories.sort()).toEqual(["earbuds", "watch"]);
  });
});

describe("ranking", () => {
  const rows = [
    row({
      variantId: "a",
      deviceName: "iPhone 14",
      deviceSlug: "iphone-14",
      priceGhs: 3900,
      year: 2022,
    }),
    row({
      variantId: "b",
      deviceName: "iPhone 15 Pro",
      deviceSlug: "iphone-15-pro",
      priceGhs: 7200,
    }),
    row({
      variantId: "c",
      deviceName: "iPhone 17",
      deviceSlug: "iphone-17",
      condition: "new",
      priceGhs: 10750,
      year: 2025,
    }),
    row({
      variantId: "d",
      deviceName: "MacBook Air 13-inch (M2)",
      seriesName: "MacBook",
      seriesSlug: "macbook",
      deviceSlug: "mba-m2",
      priceGhs: 8700,
      year: 2022,
    }),
  ];

  it("never returns something over budget or the wrong condition", () => {
    const need = parseNeed("UK used phone under 6000");
    const out = filterByNeed(rows, need);
    expect(out.map((r) => r.variantId)).toEqual(["a"]);
  });

  it("keeps laptops out of a phone search and vice versa", () => {
    expect(filterByNeed(rows, parseNeed("a laptop")).map((r) => r.variantId)).toEqual(["d"]);
    expect(filterByNeed(rows, parseNeed("a phone")).every((r) => r.variantId !== "d")).toBe(true);
  });

  it("prefers Pro models for a camera ask within budget", () => {
    const picks = rankBasic(rows, parseNeed("great camera phone under 8000, UK used"));
    expect(picks[0]!.row.variantId).toBe("b");
    expect(picks[0]!.reason).toContain("budget");
  });

  it("returns nothing strict when nothing fits, and loosens the budget for the AI shortlist", () => {
    const need = parseNeed("phone under 1000");
    expect(rankBasic(rows, need)).toEqual([]);
    expect(rankWithFallback(rows, need).relaxed).toBe("budget");
    // phones only: the budget is loosened, never the kind of product
    expect(
      shortlistForAi(rows, need)
        .map((r) => r.variantId)
        .sort(),
    ).toEqual(["a", "b", "c"]);
  });

  it("gives at most one pick per model", () => {
    const dupes = [
      row({ variantId: "x", priceGhs: 5000 }),
      row({ variantId: "y", priceGhs: 5700 }),
    ];
    expect(rankBasic(dupes, parseNeed("iphone under 6000"))).toHaveLength(1);
  });
});
