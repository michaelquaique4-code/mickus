import { describe, expect, it } from "vitest";
import { searchItems, searchScore } from "./search";

const names = [
  "iPhone 15",
  "iPhone 15 Pro Max",
  "iPhone 16",
  "iPhone 16e",
  "iPhone 150 Fantasy",
  "MacBook Air 13-inch (M2)",
  "AirPods Pro 3",
  "PS5 Slim Digital Edition",
  "Apple Watch Series 9",
];
const find = (q: string) => searchItems(names, q, (n) => n);

describe("forgiving search", () => {
  it("finds a model however the spacing is typed", () => {
    expect(find("iphone 15 promax")[0]).toBe("iPhone 15 Pro Max");
    expect(find("i phone 15 pro max")[0]).toBe("iPhone 15 Pro Max");
    expect(find("macbook air m2")).toContain("MacBook Air 13-inch (M2)");
    expect(find("mac book air")).toContain("MacBook Air 13-inch (M2)");
  });

  it("forgives a small typo", () => {
    expect(find("iphne 16")).toContain("iPhone 16");
    expect(find("macbok")).toContain("MacBook Air 13-inch (M2)");
    expect(find("airpod pro")).toContain("AirPods Pro 3");
  });

  it("understands everyday words", () => {
    expect(find("laptop")).toContain("MacBook Air 13-inch (M2)");
    expect(find("playstation")).toContain("PS5 Slim Digital Edition");
    expect(find("earbuds")).toContain("AirPods Pro 3");
    expect(find("phone 16").slice(0, 2)).toContain("iPhone 16");
  });

  it("never confuses model numbers", () => {
    expect(find("iphone 15")).not.toContain("iPhone 150 Fantasy");
    expect(find("iphone 15")).not.toContain("iPhone 16");
    expect(find("iphone 16")).not.toContain("iPhone 16e"); // "16" must not match "16e"
  });

  it("finds nothing when a word has no match, rather than guessing", () => {
    expect(find("iphone 15 samsung")).toEqual([]);
    expect(searchScore("zzzz", "iPhone 15")).toBe(0);
  });

  it("returns everything for an empty search", () => {
    expect(find("  ")).toEqual(names);
  });

  it("ranks exact words above prefixes above typos", () => {
    expect(searchScore("watch", "Apple Watch")).toBeGreaterThan(searchScore("wat", "Apple Watch"));
    expect(searchScore("wat", "Apple Watch")).toBeGreaterThan(searchScore("wach", "Apple Watch"));
  });
});
