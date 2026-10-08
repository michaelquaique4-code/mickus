// SERVER ONLY — Products module (Paystack-style admin) data access.
import type { Database, Json } from "@/integrations/supabase/types";
import type {
  DeliveryZone,
  DiscountCode,
  ProductCard,
  ProductDetail,
  ProductOption,
  ProductOrder,
  ProductSettings,
  ProductVariantRow,
  StockStatus,
} from "./products-types";

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

const COUNTED = new Set(["pending", "processing", "shipped", "delivered"]);

function deriveStock(
  variants: {
    stock_quantity: number;
    unlimited_stock: boolean;
    low_stock_threshold: number | null;
    is_active: boolean;
  }[],
  status: string,
): { stockStatus: StockStatus; totalStock: number; unlimited: boolean } {
  const active = variants.filter((v) => v.is_active);
  const unlimited = active.some((v) => v.unlimited_stock);
  const totalStock = active.reduce((s, v) => s + (v.unlimited_stock ? 0 : v.stock_quantity), 0);
  if (status === "draft") return { stockStatus: "draft", totalStock, unlimited };
  if (unlimited) return { stockStatus: "in_stock", totalStock, unlimited };
  if (totalStock <= 0) return { stockStatus: "out_of_stock", totalStock, unlimited };
  const low = active.some(
    (v) =>
      !v.unlimited_stock &&
      v.stock_quantity <= (v.low_stock_threshold ?? 2) &&
      v.stock_quantity > 0,
  );
  return { stockStatus: low ? "low_stock" : "in_stock", totalStock, unlimited };
}

export async function listProducts(): Promise<ProductCard[]> {
  const sb = await admin();
  const [{ data: devices }, { data: series }, { data: variants }, { data: images }] =
    await Promise.all([
      sb.from("devices").select("*").order("sort_order"),
      sb.from("series").select("id, name, slug"),
      sb
        .from("variants")
        .select(
          "device_id, price_ghs, stock_quantity, unlimited_stock, low_stock_threshold, is_active",
        ),
      sb.from("product_images").select("device_id, image_url, sort_order").order("sort_order"),
    ]);

  return (devices ?? []).map((d) => {
    const vs = (variants ?? []).filter((v) => v.device_id === d.id);
    const active = vs.filter((v) => v.is_active);
    const prices = active.map((v) => Number(v.price_ghs));
    const s = (series ?? []).find((x) => x.id === d.series_id);
    const stock = deriveStock(vs, d.status);
    return {
      id: d.id,
      name: d.name,
      slug: d.slug,
      seriesName: s?.name ?? "Uncategorised",
      seriesSlug: s?.slug ?? "",
      imageUrl: (images ?? []).find((i) => i.device_id === d.id)?.image_url ?? null,
      status: (d.status as "live" | "draft") ?? "live",
      ...stock,
      minPrice: prices.length ? Math.min(...prices) : null,
      maxPrice: prices.length ? Math.max(...prices) : null,
      variantCount: vs.length,
      updatedAt: d.updated_at,
    };
  });
}

export async function getProduct(id: string): Promise<ProductDetail | null> {
  const sb = await admin();
  const { data: device } = await sb.from("devices").select("*").eq("id", id).maybeSingle();
  if (!device) return null;

  const [
    { data: series },
    { data: variants },
    { data: images },
    { data: options },
    { data: discounts },
    { data: zones },
    { data: settings },
  ] = await Promise.all([
    sb.from("series").select("name, slug").eq("id", device.series_id).maybeSingle(),
    sb.from("variants").select("*").eq("device_id", id).order("price_ghs"),
    sb.from("product_images").select("*").eq("device_id", id).order("sort_order"),
    sb.from("product_options").select("*").eq("device_id", id).order("sort_order"),
    sb.from("discount_codes").select("*").eq("device_id", id).order("created_at"),
    sb.from("delivery_zones").select("*").order("sort_order"),
    sb.from("product_settings").select("*").eq("device_id", id).maybeSingle(),
  ]);

  const variantIds = (variants ?? []).map((v) => v.id);
  const { data: lineItems } = variantIds.length
    ? await sb
        .from("order_items")
        .select("order_id, variant_id, device_name, options_label, quantity, price_at_purchase")
        .in("variant_id", variantIds)
    : { data: [] as never[] };

  const orderIds = Array.from(new Set((lineItems ?? []).map((i) => i.order_id)));
  const { data: orderRows } = orderIds.length
    ? await sb
        .from("orders")
        .select("*")
        .in("id", orderIds)
        .order("created_at", { ascending: false })
    : { data: [] as never[] };

  const { data: allItems } = orderIds.length
    ? await sb
        .from("order_items")
        .select("order_id, device_name, options_label, quantity, price_at_purchase")
        .in("order_id", orderIds)
    : { data: [] as never[] };

  const counted = (orderRows ?? []).filter(
    (o) => COUNTED.has(o.status) && o.payment_status !== "refunded",
  );
  const countedIds = new Set(counted.map((o) => o.id));

  const perVariant = new Map<string, { units: number; revenue: number }>();
  for (const li of lineItems ?? []) {
    if (!countedIds.has(li.order_id) || !li.variant_id) continue;
    const cur = perVariant.get(li.variant_id) ?? { units: 0, revenue: 0 };
    cur.units += li.quantity;
    cur.revenue += li.quantity * Number(li.price_at_purchase);
    perVariant.set(li.variant_id, cur);
  }

  const variantRows: ProductVariantRow[] = (variants ?? []).map((v) => {
    const agg = perVariant.get(v.id) ?? { units: 0, revenue: 0 };
    return {
      id: v.id,
      condition: v.condition,
      modelVariant: v.model_variant,
      storageLabel: v.storage_label,
      storageGb: v.storage_gb,
      simType: v.sim_type,
      priceGhs: Number(v.price_ghs),
      stockQuantity: v.stock_quantity,
      unlimitedStock: v.unlimited_stock,
      lowStockThreshold: v.low_stock_threshold,
      minOrder: v.min_order,
      maxOrder: v.max_order,
      isActive: v.is_active,
      imageCount: (images ?? []).filter((i) => i.variant_id === v.id).length,
      unitsSold: agg.units,
      revenueGhs: agg.revenue,
    };
  });

  const orders: ProductOrder[] = (orderRows ?? []).map((o) => ({
    id: o.id,
    orderNumber: o.order_number,
    customerName: o.customer_name,
    email: o.email,
    phone: o.phone,
    address: o.address,
    city: o.city,
    notes: o.notes,
    status: o.status,
    paymentStatus: o.payment_status,
    totalGhs: Number(o.total_ghs),
    createdAt: o.created_at,
    updatedAt: o.updated_at,
    productSubtotal: (lineItems ?? [])
      .filter((i) => i.order_id === o.id)
      .reduce((s, i) => s + i.quantity * Number(i.price_at_purchase), 0),
    items: (allItems ?? [])
      .filter((i) => i.order_id === o.id)
      .map((i) => ({
        name: i.device_name,
        options: i.options_label,
        quantity: i.quantity,
        price: Number(i.price_at_purchase),
      })),
  }));

  return {
    id: device.id,
    name: device.name,
    slug: device.slug,
    description: device.description,
    status: (device.status as "live" | "draft") ?? "live",
    backgroundColor: device.background_color,
    seriesName: series?.name ?? "Uncategorised",
    seriesSlug: series?.slug ?? "",
    specSheet: Array.isArray(device.spec_sheet)
      ? (device.spec_sheet as unknown as { label: string; value: string }[])
      : [],
    images: (images ?? []).map((i) => ({ id: i.id, url: i.image_url, alt: i.alt_text })),
    variants: variantRows,
    options: (options ?? []).map((o): ProductOption => ({
      id: o.id,
      name: o.name,
      values: Array.isArray(o.values) ? (o.values as unknown as string[]) : [],
      sortOrder: o.sort_order,
    })),
    discounts: (discounts ?? []).map((d): DiscountCode => ({
      id: d.id,
      code: d.code,
      discountType: d.discount_type as "fixed" | "percentage",
      discountValue: Number(d.discount_value),
      minOrderAmount: d.min_order_amount === null ? null : Number(d.min_order_amount),
      maxUsePerCustomer: d.max_use_per_customer,
      maxClaims: d.max_claims,
      startsAt: d.starts_at,
      endsAt: d.ends_at,
      usageCount: d.usage_count,
      isActive: d.is_active,
    })),
    deliveryZones: (zones ?? []).map((z): DeliveryZone => ({
      id: z.id,
      name: z.name,
      feeGhs: Number(z.fee_ghs),
      sortOrder: z.sort_order,
    })),
    settings: {
      deliveryAddressMode:
        (settings?.delivery_address_mode as ProductSettings["deliveryAddressMode"]) ?? "required",
      deliveryNoteMode:
        (settings?.delivery_note_mode as ProductSettings["deliveryNoteMode"]) ?? "optional",
      redirectUrl: settings?.redirect_url ?? null,
      successMessage: settings?.success_message ?? null,
      notificationEmails: Array.isArray(settings?.notification_emails)
        ? (settings?.notification_emails as unknown as string[])
        : [],
      splitMode: (settings?.split_mode as ProductSettings["splitMode"]) ?? "none",
    },
    orders,
    unitsSold: variantRows.reduce((s, v) => s + v.unitsSold, 0),
    revenueGhs: variantRows.reduce((s, v) => s + v.revenueGhs, 0),
    updatedAt: device.updated_at,
  };
}

/* ---------- mutations ---------- */

export async function setProductStatus(id: string, status: "live" | "draft") {
  const sb = await admin();
  const { error } = await sb.from("devices").update({ status }).eq("id", id);
  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function updateProductInfo(input: {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  backgroundColor: string | null;
}) {
  const sb = await admin();
  const { error } = await sb
    .from("devices")
    .update({
      name: input.name,
      slug: input.slug,
      description: input.description,
      background_color: input.backgroundColor,
    })
    .eq("id", input.id);
  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function duplicateProduct(id: string) {
  const sb = await admin();
  const { data: device } = await sb.from("devices").select("*").eq("id", id).maybeSingle();
  if (!device) throw new Error("Product not found.");
  const { data: created, error } = await sb
    .from("devices")
    .insert({
      series_id: device.series_id,
      name: `${device.name} (copy)`,
      slug: `${device.slug}-copy-${Math.random().toString(36).slice(2, 6)}`,
      description: device.description,
      spec_sheet: device.spec_sheet as Json,
      sort_order: device.sort_order + 1,
      is_active: false,
      status: "draft",
    })
    .select("id")
    .single();
  if (error || !created) throw new Error(error?.message ?? "Could not duplicate.");

  const [{ data: variants }, { data: images }] = await Promise.all([
    sb.from("variants").select("*").eq("device_id", id),
    sb.from("product_images").select("*").eq("device_id", id),
  ]);
  if (variants?.length) {
    await sb.from("variants").insert(
      variants.map((v) => ({
        device_id: created.id,
        condition: v.condition,
        model_variant: v.model_variant,
        storage_label: v.storage_label,
        storage_gb: v.storage_gb,
        sim_type: v.sim_type,
        price_ghs: v.price_ghs,
        stock_quantity: v.stock_quantity,
        unlimited_stock: v.unlimited_stock,
        low_stock_threshold: v.low_stock_threshold,
        min_order: v.min_order,
        max_order: v.max_order,
        is_active: v.is_active,
      })),
    );
  }
  if (images?.length) {
    await sb.from("product_images").insert(
      images
        .filter((i) => !i.variant_id)
        .map((i) => ({
          device_id: created.id,
          image_url: i.image_url,
          alt_text: i.alt_text,
          sort_order: i.sort_order,
        })),
    );
  }
  return { ok: true, id: created.id };
}

export async function archiveProduct(id: string) {
  const sb = await admin();
  const { error } = await sb
    .from("devices")
    .update({ is_active: false, status: "draft" })
    .eq("id", id);
  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function updateVariantRow(input: {
  id: string;
  priceGhs?: number;
  stockQuantity?: number;
  unlimitedStock?: boolean;
  lowStockThreshold?: number | null;
  minOrder?: number | null;
  maxOrder?: number | null;
  isActive?: boolean;
}) {
  const sb = await admin();
  const row: Database["public"]["Tables"]["variants"]["Update"] = {};
  if (input.priceGhs !== undefined) row.price_ghs = input.priceGhs;
  if (input.stockQuantity !== undefined) row.stock_quantity = input.stockQuantity;
  if (input.unlimitedStock !== undefined) row.unlimited_stock = input.unlimitedStock;
  if (input.lowStockThreshold !== undefined) row.low_stock_threshold = input.lowStockThreshold;
  if (input.minOrder !== undefined) row.min_order = input.minOrder;
  if (input.maxOrder !== undefined) row.max_order = input.maxOrder;
  if (input.isActive !== undefined) row.is_active = input.isActive;
  if (!Object.keys(row).length) return { ok: true };
  const { error } = await sb.from("variants").update(row).eq("id", input.id);

  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function saveProductOption(input: {
  id: string | null;
  deviceId: string;
  name: string;
  values: string[];
  sortOrder: number;
}) {
  const sb = await admin();
  const row = {
    device_id: input.deviceId,
    name: input.name,
    values: input.values as unknown as Json,
    sort_order: input.sortOrder,
  };
  const { error } = input.id
    ? await sb.from("product_options").update(row).eq("id", input.id)
    : await sb.from("product_options").insert(row);
  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function deleteProductOption(id: string) {
  const sb = await admin();
  const { error } = await sb.from("product_options").delete().eq("id", id);
  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function saveDiscountCode(input: {
  id: string | null;
  deviceId: string;
  code: string;
  discountType: "fixed" | "percentage";
  discountValue: number;
  minOrderAmount: number | null;
  maxUsePerCustomer: number | null;
  maxClaims: number | null;
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
}) {
  const sb = await admin();
  const row = {
    device_id: input.deviceId,
    code: input.code,
    discount_type: input.discountType,
    discount_value: input.discountValue,
    min_order_amount: input.minOrderAmount,
    max_use_per_customer: input.maxUsePerCustomer,
    max_claims: input.maxClaims,
    starts_at: input.startsAt,
    ends_at: input.endsAt,
    is_active: input.isActive,
  };
  const { error } = input.id
    ? await sb.from("discount_codes").update(row).eq("id", input.id)
    : await sb.from("discount_codes").insert(row);
  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function deleteDiscountCode(id: string) {
  const sb = await admin();
  const { error } = await sb.from("discount_codes").delete().eq("id", id);
  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function saveDeliveryZone(input: {
  id: string | null;
  name: string;
  feeGhs: number;
  sortOrder: number;
}) {
  const sb = await admin();
  const row = { name: input.name, fee_ghs: input.feeGhs, sort_order: input.sortOrder };
  const { error } = input.id
    ? await sb.from("delivery_zones").update(row).eq("id", input.id)
    : await sb.from("delivery_zones").insert(row);
  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function deleteDeliveryZone(id: string) {
  const sb = await admin();
  const { error } = await sb.from("delivery_zones").delete().eq("id", id);
  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function saveProductSettings(input: {
  deviceId: string;
  deliveryAddressMode: "disabled" | "optional" | "required";
  deliveryNoteMode: "disabled" | "optional" | "required";
  redirectUrl: string | null;
  successMessage: string | null;
  notificationEmails: string[];
  splitMode: "none" | "percentage" | "fixed";
}) {
  const sb = await admin();
  const { error } = await sb.from("product_settings").upsert(
    {
      device_id: input.deviceId,
      delivery_address_mode: input.deliveryAddressMode,
      delivery_note_mode: input.deliveryNoteMode,
      redirect_url: input.redirectUrl,
      success_message: input.successMessage,
      notification_emails: input.notificationEmails as unknown as Json,
      split_mode: input.splitMode,
    },
    { onConflict: "device_id" },
  );
  if (error) throw new Error(error.message);
  return { ok: true };
}

/* ---------- product photos ---------- */

const IMAGE_BUCKET = "product-images";

export async function addProductImage(input: {
  deviceId: string;
  fileName: string;
  contentType: string;
  base64: string;
  altText: string | null;
}) {
  const sb = await admin();
  const ext = (input.fileName.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
  const path = `${input.deviceId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext || "jpg"}`;
  const bytes = Uint8Array.from(atob(input.base64), (c) => c.charCodeAt(0));

  const { error: upErr } = await sb.storage
    .from(IMAGE_BUCKET)
    .upload(path, bytes, { contentType: input.contentType, upsert: false });
  if (upErr) throw new Error(upErr.message);

  const { data: existing } = await sb
    .from("product_images")
    .select("sort_order")
    .eq("device_id", input.deviceId)
    .order("sort_order", { ascending: false })
    .limit(1);

  const { error } = await sb.from("product_images").insert({
    device_id: input.deviceId,
    image_url: `/api/public/product-image/${path}`,
    alt_text: input.altText,
    sort_order: (existing?.[0]?.sort_order ?? -1) + 1,
  });
  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function deleteProductImage(id: string) {
  const sb = await admin();
  const { data: row } = await sb
    .from("product_images")
    .select("image_url")
    .eq("id", id)
    .maybeSingle();
  await sb.from("product_images").delete().eq("id", id);
  const prefix = "/api/public/product-image/";
  if (row?.image_url?.startsWith(prefix)) {
    await sb.storage.from(IMAGE_BUCKET).remove([row.image_url.slice(prefix.length)]);
  }
  return { ok: true };
}

export async function readProductImage(path: string) {
  const sb = await admin();
  const { data, error } = await sb.storage.from(IMAGE_BUCKET).download(path);
  if (error || !data) return null;
  return {
    bytes: new Uint8Array(await data.arrayBuffer()),
    contentType: data.type || "image/jpeg",
  };
}
