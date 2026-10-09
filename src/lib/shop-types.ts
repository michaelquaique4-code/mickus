/** The few things a shopper thinks in. Series slugs are grouped into these. */
export type ShopType = "iphone" | "watch" | "ipad" | "mac" | "airpods" | "console";

export const SHOP_TYPES: { value: ShopType; label: string; blurb: string }[] = [
  { value: "iphone", label: "iPhone", blurb: "Phones" },
  { value: "watch", label: "Apple Watch", blurb: "Watches" },
  { value: "ipad", label: "iPad", blurb: "Tablets" },
  { value: "mac", label: "MacBook", blurb: "Laptops" },
  { value: "airpods", label: "AirPods", blurb: "Earbuds" },
  { value: "console", label: "PS5", blurb: "Gaming" },
];

export function typeOfSeries(slug: string): ShopType | null {
  if (slug.startsWith("iphone")) return "iphone";
  if (slug === "apple-watch") return "watch";
  if (slug === "ipad") return "ipad";
  if (slug === "macbook") return "mac";
  if (slug === "airpods") return "airpods";
  if (slug === "playstation") return "console";
  return null;
}

export const isShopType = (v: unknown): v is ShopType =>
  typeof v === "string" && SHOP_TYPES.some((t) => t.value === v);

/** One line per model, light enough to send to the browser for instant search. */
export type DeviceIndexItem = {
  id: string;
  name: string;
  slug: string;
  seriesSlug: string;
  seriesName: string;
  imageUrl: string | null;
  fromPriceGhs: number | null;
  conditions: ("new" | "used")[];
  /** True when at least one option can be bought today. */
  inStock: boolean;
};
