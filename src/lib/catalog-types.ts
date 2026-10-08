export type Condition = "new" | "used";

/** Flat delivery fee added to every order. Shown in the bag and charged at checkout. */
export const DELIVERY_FEE_GHS = 60;

/** Stand-in quantity for variants marked "unlimited stock" so quantity pickers keep working. */
export const UNLIMITED_STOCK_CAP = 99;

export type SeriesSummary = {
  id: string;
  name: string;
  slug: string;
  tagline: string | null;
  heroImageUrl: string | null;
  deviceCount: number;
  fromPriceGhs: number | null;
  conditions: Condition[];
};

export type VariantSummary = {
  id: string;
  condition: Condition;
  storageLabel: string | null;
  storageGb: number | null;
  simType: string | null;
  modelVariant: string | null;
  priceGhs: number;
  stockQuantity: number;
};

export type DeviceSummary = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  fromPriceGhs: number | null;
  conditions: Condition[];
};

export type SeriesDetail = {
  series: SeriesSummary;
  devices: DeviceSummary[];
};

export type SpecLine = { label: string; value: string };

export type DeviceDetail = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  specSheet: SpecLine[];
  seriesName: string;
  seriesSlug: string;
  images: { url: string; alt: string | null }[];
  variants: VariantSummary[];
};

export type CartVariant = {
  variantId: string;
  deviceName: string;
  seriesSlug: string;
  deviceSlug: string;
  optionsLabel: string;
  condition: Condition;
  priceGhs: number;
  stockQuantity: number;
  imageUrl: string | null;
};

export type CheckoutResult = {
  authorizationUrl: string;
  reference: string;
  orderNumber: string;
};

export type PaymentStatus = "paid" | "pending" | "failed";

export type OrderConfirmation = {
  orderNumber: string;
  status: string;
  paymentStatus: PaymentStatus;
  totalGhs: number;
  customerName: string;
  email: string;
  items: { name: string; options: string | null; quantity: number; price: number }[];
};

export function formatCedi(value: number) {
  return new Intl.NumberFormat("en-GH", {
    style: "currency",
    currency: "GHS",
    maximumFractionDigits: 0,
  }).format(value);
}

export function variantOptionsLabel(v: {
  condition: string;
  storageLabel?: string | null;
  simType?: string | null;
  modelVariant?: string | null;
}) {
  const parts = [
    v.condition === "new" ? "Brand new" : "UK used",
    v.storageLabel ?? null,
    v.modelVariant ?? null,
    v.simType ? (v.simType === "esim" ? "eSIM" : "Physical SIM") : null,
  ].filter(Boolean);
  return parts.join(" · ");
}
