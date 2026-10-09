// SERVER ONLY — catalog reads, checkout and admin catalog/order mutations.
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { DeviceIndexItem } from "./shop-types";
import {
  DELIVERY_FEE_GHS,
  UNLIMITED_STOCK_CAP,
  variantOptionsLabel,
  type CartVariant,
  type CheckoutResult,
  type Condition,
  type DeviceDetail,
  type OrderConfirmation,
  type PaymentStatus,
  type SeriesDetail,
  type SeriesSummary,
  type SpecLine,
} from "./catalog-types";

function publicClient() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`)
          h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

/** Units a shopper can actually buy: unlimited variants never run out, others use the counted stock. */
const availableStock = (v: { stock_quantity: number; unlimited_stock: boolean | null }) =>
  v.unlimited_stock ? UNLIMITED_STOCK_CAP : Math.max(0, v.stock_quantity);

const asCondition = (v: string): Condition => (v === "new" ? "new" : "used");
const uniqueConditions = (rows: { condition: string }[]) =>
  Array.from(new Set(rows.map((r) => asCondition(r.condition))));

let indexCache: { at: number; items: DeviceIndexItem[] } | null = null;

/**
 * Every live model in one light list, so the shop can search and filter instantly in the browser and the
 * home page can show what is in stock today. Cached for 30 seconds.
 */
export async function listDeviceIndex(): Promise<DeviceIndexItem[]> {
  if (indexCache && Date.now() - indexCache.at < 30_000) return indexCache.items;

  const sb = publicClient();
  const [{ data: series }, { data: devices }, { data: variants }, { data: images }] =
    await Promise.all([
      sb
        .from("series")
        .select("id, name, slug, sort_order")
        .eq("is_active", true)
        .order("sort_order"),
      sb
        .from("devices")
        .select("id, name, slug, series_id, sort_order")
        .eq("is_active", true)
        .eq("status", "live")
        .order("sort_order"),
      sb
        .from("variants")
        .select("device_id, condition, price_ghs, stock_quantity, unlimited_stock")
        .eq("is_active", true),
      sb
        .from("product_images")
        .select("device_id, image_url, sort_order")
        .order("sort_order")
        .limit(5000),
    ]);

  const seriesById = new Map((series ?? []).map((s) => [s.id, s]));
  const image = new Map<string, string>();
  for (const i of images ?? []) if (!image.has(i.device_id)) image.set(i.device_id, i.image_url);
  const byDevice = new Map<string, NonNullable<typeof variants>>();
  for (const v of variants ?? []) {
    const list = byDevice.get(v.device_id) ?? [];
    list.push(v);
    byDevice.set(v.device_id, list);
  }

  const items: DeviceIndexItem[] = [];
  for (const d of devices ?? []) {
    const sr = seriesById.get(d.series_id);
    if (!sr) continue;
    const rows = byDevice.get(d.id) ?? [];
    items.push({
      id: d.id,
      name: d.name,
      slug: d.slug,
      seriesSlug: sr.slug,
      seriesName: sr.name,
      imageUrl: image.get(d.id) ?? null,
      fromPriceGhs: rows.length ? Math.min(...rows.map((v) => Number(v.price_ghs))) : null,
      conditions: uniqueConditions(rows),
      inStock: rows.some((v) => availableStock(v) > 0),
    });
  }
  // Keep the shop's own order: series order first, then each series' device order.
  const order = new Map((series ?? []).map((s, i) => [s.slug, i]));
  items.sort((a, b) => (order.get(a.seriesSlug) ?? 99) - (order.get(b.seriesSlug) ?? 99));

  indexCache = { at: Date.now(), items };
  return items;
}

export async function listSeries(): Promise<SeriesSummary[]> {
  const sb = publicClient();
  const [{ data: series }, { data: devices }, { data: variants }] = await Promise.all([
    sb
      .from("series")
      .select("id, name, slug, tagline, hero_image_url")
      .eq("is_active", true)
      .order("sort_order"),
    sb.from("devices").select("id, series_id").eq("is_active", true).eq("status", "live"),
    sb.from("variants").select("device_id, price_ghs, condition").eq("is_active", true),
  ]);

  // Group once, then read per series, instead of re-filtering every variant for every series.
  const deviceSeries = new Map((devices ?? []).map((d) => [d.id, d.series_id]));
  const deviceCounts = new Map<string, number>();
  for (const d of devices ?? [])
    deviceCounts.set(d.series_id, (deviceCounts.get(d.series_id) ?? 0) + 1);
  const variantsBySeries = new Map<string, { price_ghs: number | string; condition: string }[]>();
  for (const v of variants ?? []) {
    const seriesId = deviceSeries.get(v.device_id);
    if (!seriesId) continue;
    const list = variantsBySeries.get(seriesId) ?? [];
    list.push(v);
    variantsBySeries.set(seriesId, list);
  }

  return (series ?? []).map((s) => {
    const rows = variantsBySeries.get(s.id) ?? [];
    return {
      id: s.id,
      name: s.name,
      slug: s.slug,
      tagline: s.tagline,
      heroImageUrl: s.hero_image_url,
      deviceCount: deviceCounts.get(s.id) ?? 0,
      fromPriceGhs: rows.length ? Math.min(...rows.map((v) => Number(v.price_ghs))) : null,
      conditions: uniqueConditions(rows),
    };
  });
}

export async function getSeriesDetail(slug: string): Promise<SeriesDetail | null> {
  const sb = publicClient();
  const { data: s } = await sb
    .from("series")
    .select("id, name, slug, tagline, hero_image_url")
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();
  if (!s) return null;

  const { data: devices } = await sb
    .from("devices")
    .select("id, name, slug, description")
    .eq("series_id", s.id)
    .eq("is_active", true)
    .eq("status", "live")
    .order("sort_order");

  const ids = (devices ?? []).map((d) => d.id);
  const [{ data: variants }, { data: images }] = await Promise.all([
    sb
      .from("variants")
      .select("device_id, price_ghs, condition")
      .in("device_id", ids)
      .eq("is_active", true),
    sb
      .from("product_images")
      .select("device_id, image_url, sort_order")
      .in("device_id", ids)
      .order("sort_order"),
  ]);

  const list = (devices ?? []).map((d) => {
    const rows = (variants ?? []).filter((v) => v.device_id === d.id);
    return {
      id: d.id,
      name: d.name,
      slug: d.slug,
      description: d.description,
      imageUrl: (images ?? []).find((i) => i.device_id === d.id)?.image_url ?? s.hero_image_url,
      fromPriceGhs: rows.length ? Math.min(...rows.map((v) => Number(v.price_ghs))) : null,
      conditions: uniqueConditions(rows),
    };
  });

  const allRows = variants ?? [];
  return {
    series: {
      id: s.id,
      name: s.name,
      slug: s.slug,
      tagline: s.tagline,
      heroImageUrl: s.hero_image_url,
      deviceCount: list.length,
      fromPriceGhs: allRows.length ? Math.min(...allRows.map((v) => Number(v.price_ghs))) : null,
      conditions: uniqueConditions(allRows),
    },
    devices: list,
  };
}

export async function getDeviceDetail(
  seriesSlug: string,
  deviceSlug: string,
): Promise<DeviceDetail | null> {
  const sb = publicClient();
  const { data: s } = await sb
    .from("series")
    .select("id, name, slug, hero_image_url")
    .eq("slug", seriesSlug)
    .eq("is_active", true)
    .maybeSingle();
  if (!s) return null;

  const { data: d } = await sb
    .from("devices")
    .select("id, name, slug, description, spec_sheet")
    .eq("series_id", s.id)
    .eq("slug", deviceSlug)
    .eq("is_active", true)
    .eq("status", "live")
    .maybeSingle();
  if (!d) return null;

  const [{ data: variants }, { data: images }] = await Promise.all([
    sb
      .from("variants")
      .select(
        "id, condition, storage_label, storage_gb, sim_type, model_variant, price_ghs, stock_quantity, unlimited_stock",
      )
      .eq("device_id", d.id)
      .eq("is_active", true)
      .order("price_ghs"),
    sb
      .from("product_images")
      .select("image_url, alt_text, sort_order")
      .eq("device_id", d.id)
      .order("sort_order"),
  ]);

  const specs = Array.isArray(d.spec_sheet) ? (d.spec_sheet as unknown as SpecLine[]) : [];

  return {
    id: d.id,
    name: d.name,
    slug: d.slug,
    description: d.description,
    specSheet: specs,
    seriesName: s.name,
    seriesSlug: s.slug,
    images: (images ?? []).length
      ? (images ?? []).map((i) => ({ url: i.image_url, alt: i.alt_text }))
      : s.hero_image_url
        ? [{ url: s.hero_image_url, alt: d.name }]
        : [],
    variants: (variants ?? []).map((v) => ({
      id: v.id,
      condition: asCondition(v.condition),
      storageLabel: v.storage_label,
      storageGb: v.storage_gb,
      simType: v.sim_type,
      modelVariant: v.model_variant,
      priceGhs: Number(v.price_ghs),
      stockQuantity: availableStock(v),
    })),
  };
}

export async function getCartVariants(ids: string[]): Promise<CartVariant[]> {
  if (!ids.length) return [];
  const sb = publicClient();
  const { data: variants } = await sb
    .from("variants")
    .select(
      "id, device_id, condition, storage_label, sim_type, model_variant, price_ghs, stock_quantity, unlimited_stock",
    )
    .in("id", ids)
    .eq("is_active", true);
  if (!variants?.length) return [];

  const deviceIds = Array.from(new Set(variants.map((v) => v.device_id)));
  const [{ data: devices }, { data: images }] = await Promise.all([
    sb.from("devices").select("id, name, slug, series_id").in("id", deviceIds),
    sb
      .from("product_images")
      .select("device_id, image_url, sort_order")
      .in("device_id", deviceIds)
      .order("sort_order"),
  ]);
  const { data: series } = await sb
    .from("series")
    .select("id, slug")
    .in("id", Array.from(new Set((devices ?? []).map((d) => d.series_id))));

  return variants.map((v) => {
    const device = (devices ?? []).find((d) => d.id === v.device_id);
    const seriesSlug = (series ?? []).find((s) => s.id === device?.series_id)?.slug ?? "";
    return {
      variantId: v.id,
      deviceName: device?.name ?? "Device",
      seriesSlug,
      deviceSlug: device?.slug ?? "",
      optionsLabel: variantOptionsLabel({
        condition: v.condition,
        storageLabel: v.storage_label,
        simType: v.sim_type,
        modelVariant: v.model_variant,
      }),
      condition: asCondition(v.condition),
      priceGhs: Number(v.price_ghs),
      stockQuantity: availableStock(v),
      imageUrl: (images ?? []).find((i) => i.device_id === v.device_id)?.image_url ?? null,
    };
  });
}

export type CheckoutInput = {
  customer: {
    name: string;
    email: string;
    phone: string;
    address: string;
    city: string;
    notes: string;
  };
  lines: { variantId: string; qty: number }[];
  origin: string;
};

function orderNumber() {
  const d = new Date();
  const stamp = `${d.getFullYear().toString().slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `MT-${stamp}-${Math.floor(10000 + Math.random() * 90000)}`;
}

export async function createCheckout(input: CheckoutInput): Promise<CheckoutResult> {
  const sb = await admin();
  const ids = input.lines.map((l) => l.variantId);
  const priced = await getCartVariants(ids);
  if (!priced.length) throw new Error("Your bag is empty or those items are no longer available.");

  const items: { v: CartVariant; qty: number }[] = [];
  for (const l of input.lines) {
    const v = priced.find((p) => p.variantId === l.variantId);
    if (!v || v.stockQuantity < 1) {
      throw new Error(
        `${v ? v.deviceName : "An item in your bag"} is no longer available. Remove it and try again.`,
      );
    }
    if (l.qty > v.stockQuantity) {
      throw new Error(
        `Only ${v.stockQuantity} of ${v.deviceName} left. Lower the quantity and try again.`,
      );
    }
    items.push({ v, qty: l.qty });
  }

  const subtotal = items.reduce((sum, i) => sum + i.v.priceGhs * i.qty, 0);
  const total = subtotal + DELIVERY_FEE_GHS;

  // Order numbers are short and random, so retry on the rare unique-key collision.
  let order: { id: string; order_number: string } | null = null;
  let number = "";
  for (let attempt = 0; attempt < 4 && !order; attempt++) {
    number = orderNumber();
    const { data, error } = await sb
      .from("orders")
      .insert({
        order_number: number,
        customer_name: input.customer.name,
        email: input.customer.email,
        phone: input.customer.phone,
        address: input.customer.address,
        city: input.customer.city || null,
        notes: input.customer.notes || null,
        total_ghs: total,
        status: "pending",
        payment_status: "pending",
      })
      .select("id, order_number")
      .single();
    if (data) order = data;
    else if (error?.code !== "23505") break;
  }
  if (!order) throw new Error("Could not start that order. Please try again.");

  const { error: itemsError } = await sb.from("order_items").insert(
    items.map((i) => ({
      order_id: order.id,
      variant_id: i.v.variantId,
      device_name: i.v.deviceName,
      options_label: i.v.optionsLabel,
      quantity: i.qty,
      price_at_purchase: i.v.priceGhs,
      image_url: i.v.imageUrl,
    })),
  );
  if (itemsError) {
    await sb.from("orders").delete().eq("id", order.id);
    throw new Error("Could not save your order items. Please try again.");
  }

  // The reference doubles as the key for reading an order back, so it must not be guessable.
  const reference = `${number}-${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
  const { requestOrigin } = await import("./rate-limit.server");

  const res = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env["PAYSTACK_SECRET_KEY"]!}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: input.customer.email,
      amount: Math.round(total * 100),
      currency: "GHS",
      reference,
      callback_url: `${requestOrigin(input.origin)}/checkout/callback`,
      metadata: { order_id: order.id, order_number: number },
    }),
  });
  const payload = (await res.json().catch(() => ({}))) as {
    status?: boolean;
    data?: { authorization_url?: string; reference?: string };
  };
  if (!res.ok || !payload.status || !payload.data?.authorization_url) {
    await sb.from("orders").update({ payment_status: "failed" }).eq("id", order.id);
    throw new Error("Payment could not be started. Please try again in a moment.");
  }

  await sb
    .from("orders")
    .update({ paystack_reference: payload.data.reference ?? reference })
    .eq("id", order.id);

  return {
    authorizationUrl: payload.data.authorization_url,
    reference: payload.data.reference ?? reference,
    orderNumber: number,
  };
}

type PaystackVerify = {
  status?: boolean;
  data?: { status?: string; amount?: number; currency?: string };
};

/**
 * Asks Paystack what happened to a reference and settles the order to match.
 * Called from the browser callback page and from the Paystack webhook, so it must be idempotent.
 */
export async function verifyPayment(reference: string): Promise<OrderConfirmation | null> {
  const sb = await admin();

  const { data: order } = await sb
    .from("orders")
    .select(
      "id, order_number, status, payment_status, total_ghs, customer_name, email, stock_applied",
    )
    .eq("paystack_reference", reference)
    .maybeSingle();
  if (!order) return null;

  const res = await fetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
    {
      headers: { Authorization: `Bearer ${process.env["PAYSTACK_SECRET_KEY"]!}` },
    },
  );
  const payload = (await res.json().catch(() => ({}))) as PaystackVerify;
  const txStatus = payload.data?.status ?? "";

  let paymentStatus: PaymentStatus = order.payment_status === "paid" ? "paid" : "pending";

  if (payload.status && txStatus === "success" && order.payment_status !== "paid") {
    const expected = Math.round(Number(order.total_ghs) * 100);
    if (payload.data?.amount === expected && payload.data?.currency === "GHS") {
      await sb
        .from("orders")
        .update({ payment_status: "paid", status: "processing" })
        .eq("id", order.id)
        .neq("payment_status", "paid");
      if (!order.stock_applied) await sb.rpc("apply_order_stock", { _order_id: order.id });
      paymentStatus = "paid";
    } else {
      console.error("paystack amount mismatch", reference, payload.data?.amount, expected);
      await sb.from("orders").update({ payment_status: "failed" }).eq("id", order.id);
      paymentStatus = "failed";
    }
  } else if (["failed", "reversed"].includes(txStatus) && order.payment_status === "pending") {
    await sb.from("orders").update({ payment_status: "failed" }).eq("id", order.id);
    paymentStatus = "failed";
  } else if (order.payment_status === "failed") {
    paymentStatus = "failed";
  }
  // "abandoned", "ongoing", "pending" and similar stay pending: the customer may still complete payment.

  const { data: items } = await sb
    .from("order_items")
    .select("device_name, options_label, quantity, price_at_purchase")
    .eq("order_id", order.id);

  return {
    orderNumber: order.order_number,
    status: paymentStatus === "paid" && order.status === "pending" ? "processing" : order.status,
    paymentStatus,
    totalGhs: Number(order.total_ghs),
    customerName: order.customer_name,
    email: order.email,
    items: (items ?? []).map((i) => ({
      name: i.device_name,
      options: i.options_label,
      quantity: i.quantity,
      price: Number(i.price_at_purchase),
    })),
  };
}
