import phone from "@/assets/product-phone-pro.jpg";
import laptop from "@/assets/product-laptop-air.jpg";
import earbuds from "@/assets/product-earbuds.jpg";
import watch from "@/assets/product-watch.jpg";

export type Condition = "new" | "uk-used";

export type Product = {
  slug: string;
  name: string;
  tagline: string;
  category: "Phones" | "Laptops" | "Audio" | "Wearables";
  condition: Condition;
  price: number;
  compareAt?: number;
  image: string;
  accent: "supernova" | "magenta" | "vividblue" | "turquoise" | "salmon";
  specs: { label: string; value: string }[];
  story: string;
  stock: number;
};

export const products: Product[] = [
  {
    slug: "flagship-pro-256",
    name: "Flagship Pro 256GB",
    tagline: "The one everybody asks us for.",
    category: "Phones",
    condition: "new",
    price: 1450000,
    image: phone,
    accent: "supernova",
    specs: [
      { label: "Storage", value: "256GB" },
      { label: "Battery health", value: "100%" },
      { label: "Warranty", value: "12 months" },
      { label: "Box", value: "Sealed, full kit" },
    ],
    story:
      "Sealed, network-free and checked twice before it leaves our bench. Delivered nationwide in a padded M.tech box.",
    stock: 8,
  },
  {
    slug: "flagship-pro-uk-used",
    name: "Flagship Pro — UK Used",
    tagline: "Same phone. Smaller receipt.",
    category: "Phones",
    condition: "uk-used",
    price: 890000,
    compareAt: 1450000,
    image: phone,
    accent: "magenta",
    specs: [
      { label: "Grade", value: "A — light micro-marks" },
      { label: "Battery health", value: "89%+" },
      { label: "Warranty", value: "3 months M.tech cover" },
      { label: "Box", value: "M.tech kit + cable" },
    ],
    story:
      "Sourced from the UK, opened, diagnosed across 42 checkpoints, cleaned, and graded by hand. If it isn't good enough for us, it never reaches you.",
    stock: 4,
  },
  {
    slug: "ultralight-laptop-m-series",
    name: "Ultralight Laptop M-Series",
    tagline: "Silent, cold, absurdly fast.",
    category: "Laptops",
    condition: "new",
    price: 2150000,
    image: laptop,
    accent: "vividblue",
    specs: [
      { label: "Memory", value: "16GB unified" },
      { label: "Storage", value: "512GB SSD" },
      { label: "Warranty", value: "12 months" },
      { label: "Weight", value: "1.24kg" },
    ],
    story:
      "For the people who edit on the move. Set up free of charge before delivery if you want it ready out of the box.",
    stock: 5,
  },
  {
    slug: "creator-laptop-uk-used",
    name: "Creator Laptop 14 — UK Used",
    tagline: "Studio power, second life.",
    category: "Laptops",
    condition: "uk-used",
    price: 1390000,
    compareAt: 2150000,
    image: laptop,
    accent: "turquoise",
    specs: [
      { label: "Grade", value: "A- — light lid wear" },
      { label: "Cycles", value: "Under 250" },
      { label: "Warranty", value: "3 months M.tech cover" },
      { label: "Includes", value: "Charger" },
    ],
    story:
      "Bench-tested for thermals, keyboard, ports and screen uniformity. We photograph every real unit before dispatch.",
    stock: 3,
  },
  {
    slug: "noise-killer-buds",
    name: "Noise-Killer Buds",
    tagline: "Lagos traffic, muted.",
    category: "Audio",
    condition: "new",
    price: 385000,
    image: earbuds,
    accent: "salmon",
    specs: [
      { label: "ANC", value: "Adaptive" },
      { label: "Battery", value: "6h + 24h case" },
      { label: "Warranty", value: "12 months" },
      { label: "Box", value: "Sealed" },
    ],
    story: "The accessory we sell most often alongside a phone — and the one nobody returns.",
    stock: 21,
  },
  {
    slug: "series-watch-45",
    name: "Series Watch 45mm",
    tagline: "Wrist-side control.",
    category: "Wearables",
    condition: "new",
    price: 620000,
    image: watch,
    accent: "supernova",
    specs: [
      { label: "Case", value: "45mm aluminium" },
      { label: "Connectivity", value: "GPS" },
      { label: "Warranty", value: "12 months" },
      { label: "Box", value: "Sealed" },
    ],
    story: "Pairs in under a minute. We do the setup on a video call if you'd rather not fight menus.",
    stock: 9,
  },
  {
    slug: "series-watch-uk-used",
    name: "Series Watch — UK Used",
    tagline: "Half the price, all the pings.",
    category: "Wearables",
    condition: "uk-used",
    price: 310000,
    compareAt: 620000,
    image: watch,
    accent: "magenta",
    specs: [
      { label: "Grade", value: "A" },
      { label: "Battery health", value: "90%+" },
      { label: "Warranty", value: "3 months M.tech cover" },
      { label: "Includes", value: "Fresh strap" },
    ],
    story: "New strap fitted as standard, because nobody wants a stranger's sweat.",
    stock: 6,
  },
  {
    slug: "studio-over-ears",
    name: "Studio Over-Ears — UK Used",
    tagline: "Mixing-desk sound, street price.",
    category: "Audio",
    condition: "uk-used",
    price: 245000,
    compareAt: 470000,
    image: earbuds,
    accent: "vividblue",
    specs: [
      { label: "Grade", value: "A-" },
      { label: "Pads", value: "Replaced" },
      { label: "Warranty", value: "3 months M.tech cover" },
      { label: "Includes", value: "Cable + pouch" },
    ],
    story: "Fresh ear pads on every unit. Tested against a reference track before it ships.",
    stock: 2,
  },
];

export const categories = ["Phones", "Laptops", "Audio", "Wearables"] as const;

export function getProduct(slug: string) {
  return products.find((p) => p.slug === slug);
}

export function formatNaira(value: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(value);
}