export type StockStatus = "in_stock" | "low_stock" | "out_of_stock" | "draft";

export type ProductCard = {
  id: string;
  name: string;
  slug: string;
  seriesName: string;
  seriesSlug: string;
  imageUrl: string | null;
  status: "live" | "draft";
  stockStatus: StockStatus;
  totalStock: number;
  unlimited: boolean;
  minPrice: number | null;
  maxPrice: number | null;
  variantCount: number;
  updatedAt: string;
};

export type ProductVariantRow = {
  id: string;
  condition: string;
  modelVariant: string | null;
  storageLabel: string | null;
  storageGb: number | null;
  simType: string | null;
  priceGhs: number;
  stockQuantity: number;
  unlimitedStock: boolean;
  lowStockThreshold: number | null;
  minOrder: number | null;
  maxOrder: number | null;
  isActive: boolean;
  imageCount: number;
  unitsSold: number;
  revenueGhs: number;
};

export type ProductOption = {
  id: string;
  name: string;
  values: string[];
  sortOrder: number;
};

export type DiscountCode = {
  id: string;
  code: string;
  discountType: "fixed" | "percentage";
  discountValue: number;
  minOrderAmount: number | null;
  maxUsePerCustomer: number | null;
  maxClaims: number | null;
  startsAt: string | null;
  endsAt: string | null;
  usageCount: number;
  isActive: boolean;
};

export type DeliveryZone = {
  id: string;
  name: string;
  feeGhs: number;
  sortOrder: number;
};

export type ProductSettings = {
  deliveryAddressMode: "disabled" | "optional" | "required";
  deliveryNoteMode: "disabled" | "optional" | "required";
  redirectUrl: string | null;
  successMessage: string | null;
  notificationEmails: string[];
  splitMode: "none" | "percentage" | "fixed";
};

export type ProductOrder = {
  id: string;
  orderNumber: string;
  customerName: string;
  email: string;
  phone: string;
  address: string;
  city: string | null;
  notes: string | null;
  status: string;
  paymentStatus: string;
  totalGhs: number;
  createdAt: string;
  updatedAt: string;
  productSubtotal: number;
  items: { name: string; options: string | null; quantity: number; price: number }[];
};

export type ProductDetail = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  status: "live" | "draft";
  backgroundColor: string | null;
  seriesName: string;
  seriesSlug: string;
  specSheet: { label: string; value: string }[];
  images: { id: string; url: string; alt: string | null }[];
  variants: ProductVariantRow[];
  options: ProductOption[];
  discounts: DiscountCode[];
  deliveryZones: DeliveryZone[];
  settings: ProductSettings;
  orders: ProductOrder[];
  unitsSold: number;
  revenueGhs: number;
  updatedAt: string;
};

export function formatGhs(value: number) {
  return `GH₵ ${value.toLocaleString("en-GH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function variantLabel(v: {
  condition: string;
  storageLabel?: string | null;
  modelVariant?: string | null;
  simType?: string | null;
}) {
  return [
    v.condition === "new" ? "Brand new" : "UK used",
    v.modelVariant ?? null,
    v.storageLabel ?? null,
    v.simType ? (v.simType === "esim" ? "eSIM" : "Physical SIM") : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function stockStatusMeta(status: StockStatus) {
  switch (status) {
    case "in_stock":
      return { label: "In Stock", dot: "bg-emerald-500", text: "text-emerald-600" };
    case "low_stock":
      return { label: "Low Stock", dot: "bg-amber-500", text: "text-amber-600" };
    case "out_of_stock":
      return { label: "Out of Stock", dot: "bg-red-500", text: "text-red-600" };
    default:
      return { label: "Draft", dot: "bg-ink/30", text: "text-muted-foreground" };
  }
}
