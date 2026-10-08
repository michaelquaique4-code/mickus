// SERVER ONLY — catalog reads, checkout and admin catalog/order mutations.
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import {
  variantOptionsLabel,
  type CartVariant,
  type CheckoutResult,
  type Condition,
  type DeviceDetail,
  type OrderConfirmation,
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

const asCondition = (v: string): Condition => (v === "new" ? "new" : "used");
const uniqueConditions = (rows: { condition: string }[]) =>
  Array.from(new Set(rows.map((r) => asCondition(r.condition))));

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

  const deviceSeries = new Map((devices ?? []).map((d) => [d.id, d.series_id]));

  return (series ?? []).map((s) => {
    const ids = new Set((devices ?? []).filter((d) => d.series_id === s.id).map((d) => d.id));
    const rows = (variants ?? []).filter((v) => deviceSeries.get(v.device_id) === s.id);
    return {
      id: s.id,
      name: s.name,
      slug: s.slug,
      tagline: s.tagline,
      heroImageUrl: s.hero_image_url,
      deviceCount: ids.size,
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
    sb.from("variants").select("device_id, price_ghs, condition").in("device_id", ids).eq("is_active", true),
    sb.from("product_images").select("device_id, image_url, sort_order").in("device_id", ids).order("sort_order"),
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
      .select("id, condition, storage_label, storage_gb, sim_type, model_variant, price_ghs, stock_quantity")
      .eq("device_id", d.id)
      .eq("is_active", true)
      .order("price_ghs"),
    sb.from("product_images").select("image_url, alt_text, sort_order").eq("device_id", d.id).order("sort_order"),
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
      stockQuantity: v.stock_quantity,
    })),
  };
}

export async function getCartVariants(ids: string[]): Promise<CartVariant[]> {
  if (!ids.length) return [];
  const sb = publicClient();
  const { data: variants } = await sb
    .from("variants")
    .select("id, device_id, condition, storage_label, sim_type, model_variant, price_ghs, stock_quantity")
    .in("id", ids)
    .eq("is_active", true);
  if (!variants?.length) return [];

  const deviceIds = Array.from(new Set(variants.map((v) => v.device_id)));
  const [{ data: devices }, { data: images }] = await Promise.all([
    sb.from("devices").select("id, name, slug, series_id").in("id", deviceIds),
    sb.from("product_images").select("device_id, image_url, sort_order").in("device_id", deviceIds).order("sort_order"),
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
      stockQuantity: v.stock_quantity,
      imageUrl: (images ?? []).find((i) => i.device_id === v.device_id)?.image_url ?? null,
    };
  });
}

export type CheckoutInput = {
  customer: { name: string; email: string; phone: string; address: string; city: string; notes: string };
  lines: { variantId: string; qty: number }[];
  origin: string;
};

function orderNumber() {
  const d = new Date();
  const stamp = `${d.getFullYear().toString().slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `MT-${stamp}-${Math.floor(1000 + Math.random() * 9000)}`;
}

export async function createCheckout(input: CheckoutInput): Promise<CheckoutResult> {
  const sb = await admin();
  const ids = input.lines.map((l) => l.variantId);
  const priced = await getCartVariants(ids);
  if (!priced.length) throw new Error("Your bag is empty or those items are no longer available.");

  const items = input.lines
    .map((l) => {
      const v = priced.find((p) => p.variantId === l.variantId);
      if (!v) return null;
      const qty = Math.min(l.qty, Math.max(v.stockQuantity, 0));
      if (qty < 1) return null;
      return { v, qty };
    })
    .filter((x): x is { v: CartVariant; qty: number } => x !== null);

  if (!items.length) throw new Error("Everything in your bag just went out of stock.");

  const total = items.reduce((sum, i) => sum + i.v.priceGhs * i.qty, 0);
  const number = orderNumber();

  const { data: order, error } = await sb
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
  if (error || !order) throw new Error("Could not start that order. Please try again.");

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
  if (itemsError) throw new Error("Could not save your order items. Please try again.");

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
      reference: `${number}-${Date.now()}`,
      callback_url: `${input.origin}/checkout/callback`,
      metadata: { order_id: order.id, order_number: number },
    }),
  });
  const payload = (await res.json()) as {
    status?: boolean;
    data?: { authorization_url?: string; reference?: string };
  };
  if (!res.ok || !payload.status || !payload.data?.authorization_url) {
    await sb.from("orders").update({ payment_status: "failed" }).eq("id", order.id);
    throw new Error("Payment could not be started. Please try again in a moment.");
  }

  await sb
    .from("orders")
    .update({ paystack_reference: payload.data.reference ?? null })
    .eq("id", order.id);

  return {
    authorizationUrl: payload.data.authorization_url,
    reference: payload.data.reference ?? "",
    orderNumber: number,
  };
}

export async function verifyPayment(reference: string): Promise<OrderConfirmation | null> {
  const sb = await admin();
  const res = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${process.env["PAYSTACK_SECRET_KEY"]!}` },
  });
  const payload = (await res.json()) as { status?: boolean; data?: { status?: string } };
  const paid = Boolean(payload.status) && payload.data?.status === "success";

  const { data: order } = await sb
    .from("orders")
    .select("id, order_number, status, payment_status, total_ghs, customer_name, email, stock_applied")
    .eq("paystack_reference", reference)
    .maybeSingle();
  if (!order) return null;

  if (paid && order.payment_status !== "paid") {
    await sb
      .from("orders")
      .update({ payment_status: "paid", status: "processing" })
      .eq("id", order.id);
    if (!order.stock_applied) await sb.rpc("apply_order_stock", { _order_id: order.id });
  } else if (!paid && order.payment_status === "pending") {
    await sb.from("orders").update({ payment_status: "failed" }).eq("id", order.id);
  }

  const { data: items } = await sb
    .from("order_items")
    .select("device_name, options_label, quantity, price_at_purchase")
    .eq("order_id", order.id);

  return {
    orderNumber: order.order_number,
    status: paid ? "processing" : order.status,
    paymentStatus: paid ? "paid" : "failed",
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