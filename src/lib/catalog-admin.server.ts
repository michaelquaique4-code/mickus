// SERVER ONLY — store admin catalog and order operations (service role).
import type { Json } from "@/integrations/supabase/types";

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

export type AdminOrder = {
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
  items: { name: string; options: string | null; quantity: number; price: number }[];
};

export type AdminVariant = {
  id: string;
  deviceId: string;
  condition: string;
  storageLabel: string | null;
  storageGb: number | null;
  simType: string | null;
  modelVariant: string | null;
  priceGhs: number;
  stockQuantity: number;
  isActive: boolean;
};

export type AdminDevice = {
  id: string;
  seriesId: string;
  name: string;
  slug: string;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
  specSheet: { label: string; value: string }[];
  imageUrl: string | null;
  variants: AdminVariant[];
};

export type AdminSeries = {
  id: string;
  name: string;
  slug: string;
  tagline: string | null;
  heroImageUrl: string | null;
  sortOrder: number;
  isActive: boolean;
  devices: AdminDevice[];
};

export type StoreOverview = {
  orderCount: number;
  paidCount: number;
  revenueGhs: number;
  lowStock: { label: string; stock: number }[];
  recentOrders: AdminOrder[];
};

export async function loadAdminCatalog(): Promise<AdminSeries[]> {
  const sb = await admin();
  const [{ data: series }, { data: devices }, { data: variants }, { data: images }] =
    await Promise.all([
      sb.from("series").select("*").order("sort_order"),
      sb.from("devices").select("*").order("sort_order"),
      sb.from("variants").select("*").order("price_ghs"),
      sb.from("product_images").select("device_id, image_url, sort_order").order("sort_order"),
    ]);

  return (series ?? []).map((s) => ({
    id: s.id,
    name: s.name,
    slug: s.slug,
    tagline: s.tagline,
    heroImageUrl: s.hero_image_url,
    sortOrder: s.sort_order,
    isActive: s.is_active,
    devices: (devices ?? [])
      .filter((d) => d.series_id === s.id)
      .map((d) => ({
        id: d.id,
        seriesId: d.series_id,
        name: d.name,
        slug: d.slug,
        description: d.description,
        sortOrder: d.sort_order,
        isActive: d.is_active,
        specSheet: Array.isArray(d.spec_sheet)
          ? (d.spec_sheet as unknown as { label: string; value: string }[])
          : [],
        imageUrl: (images ?? []).find((i) => i.device_id === d.id)?.image_url ?? null,
        variants: (variants ?? [])
          .filter((v) => v.device_id === d.id)
          .map((v) => ({
            id: v.id,
            deviceId: v.device_id,
            condition: v.condition,
            storageLabel: v.storage_label,
            storageGb: v.storage_gb,
            simType: v.sim_type,
            modelVariant: v.model_variant,
            priceGhs: Number(v.price_ghs),
            stockQuantity: v.stock_quantity,
            isActive: v.is_active,
          })),
      })),
  }));
}

async function mapOrders(rows: Record<string, unknown>[]): Promise<AdminOrder[]> {
  const sb = await admin();
  const ids = rows.map((r) => r["id"] as string);
  const { data: items } = ids.length
    ? await sb
        .from("order_items")
        .select("order_id, device_name, options_label, quantity, price_at_purchase")
        .in("order_id", ids)
    : { data: [] };

  return rows.map((r) => ({
    id: r["id"] as string,
    orderNumber: r["order_number"] as string,
    customerName: r["customer_name"] as string,
    email: r["email"] as string,
    phone: r["phone"] as string,
    address: r["address"] as string,
    city: (r["city"] as string | null) ?? null,
    notes: (r["notes"] as string | null) ?? null,
    status: r["status"] as string,
    paymentStatus: r["payment_status"] as string,
    totalGhs: Number(r["total_ghs"]),
    createdAt: r["created_at"] as string,
    items: (items ?? [])
      .filter((i) => i.order_id === r["id"])
      .map((i) => ({
        name: i.device_name,
        options: i.options_label,
        quantity: i.quantity,
        price: Number(i.price_at_purchase),
      })),
  }));
}

export async function listAdminOrders(status: string | null): Promise<AdminOrder[]> {
  const sb = await admin();
  let query = sb.from("orders").select("*").order("created_at", { ascending: false }).limit(100);
  if (status) query = query.eq("status", status);
  const { data } = await query;
  return mapOrders((data ?? []) as unknown as Record<string, unknown>[]);
}

export async function loadStoreOverview(): Promise<StoreOverview> {
  const sb = await admin();
  const [{ data: orders }, { data: variants }, { data: devices }] = await Promise.all([
    sb.from("orders").select("*").order("created_at", { ascending: false }).limit(300),
    sb
      .from("variants")
      .select("device_id, storage_label, condition, stock_quantity")
      .eq("is_active", true),
    sb.from("devices").select("id, name"),
  ]);

  const paid = (orders ?? []).filter((o) => o.payment_status === "paid");
  const recentOrders = await mapOrders(
    ((orders ?? []).slice(0, 8) as unknown as Record<string, unknown>[]) ?? [],
  );

  return {
    orderCount: (orders ?? []).length,
    paidCount: paid.length,
    revenueGhs: paid.reduce((sum, o) => sum + Number(o.total_ghs), 0),
    lowStock: (variants ?? [])
      .filter((v) => v.stock_quantity <= 2)
      .slice(0, 12)
      .map((v) => ({
        label: `${(devices ?? []).find((d) => d.id === v.device_id)?.name ?? "Device"} · ${v.storage_label ?? v.condition}`,
        stock: v.stock_quantity,
      })),
    recentOrders,
  };
}

export async function setOrderStatus(id: string, status: string) {
  const sb = await admin();
  const { error } = await sb.from("orders").update({ status }).eq("id", id);
  if (error) throw new Error("Could not update that order.");
  return { ok: true };
}

export async function saveSeries(input: {
  id: string | null;
  name: string;
  slug: string;
  tagline: string | null;
  heroImageUrl: string | null;
  sortOrder: number;
  isActive: boolean;
}) {
  const sb = await admin();
  const row = {
    name: input.name,
    slug: input.slug,
    tagline: input.tagline,
    hero_image_url: input.heroImageUrl,
    sort_order: input.sortOrder,
    is_active: input.isActive,
  };
  const { error } = input.id
    ? await sb.from("series").update(row).eq("id", input.id)
    : await sb.from("series").insert(row);
  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function saveDevice(input: {
  id: string | null;
  seriesId: string;
  name: string;
  slug: string;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
  specSheet: { label: string; value: string }[];
  imageUrl: string | null;
}) {
  const sb = await admin();
  const row = {
    series_id: input.seriesId,
    name: input.name,
    slug: input.slug,
    description: input.description,
    sort_order: input.sortOrder,
    is_active: input.isActive,
    spec_sheet: input.specSheet as unknown as Json,
  };
  let deviceId = input.id;
  if (deviceId) {
    const { error } = await sb.from("devices").update(row).eq("id", deviceId);
    if (error) throw new Error(error.message);
  } else {
    const { data, error } = await sb.from("devices").insert(row).select("id").single();
    if (error || !data) throw new Error(error?.message ?? "Could not create that device.");
    deviceId = data.id;
  }
  if (input.imageUrl) {
    await sb.from("product_images").delete().eq("device_id", deviceId).is("variant_id", null);
    await sb.from("product_images").insert({
      device_id: deviceId,
      image_url: input.imageUrl,
      alt_text: input.name,
      sort_order: 0,
    });
  }
  return { ok: true };
}

export async function saveVariant(input: {
  id: string | null;
  deviceId: string;
  condition: string;
  storageLabel: string | null;
  storageGb: number | null;
  simType: string | null;
  modelVariant: string | null;
  priceGhs: number;
  stockQuantity: number;
  isActive: boolean;
}) {
  const sb = await admin();
  const row = {
    device_id: input.deviceId,
    condition: input.condition,
    storage_label: input.storageLabel,
    storage_gb: input.storageGb,
    sim_type: input.simType,
    model_variant: input.modelVariant,
    price_ghs: input.priceGhs,
    stock_quantity: input.stockQuantity,
    is_active: input.isActive,
  };
  const { error } = input.id
    ? await sb.from("variants").update(row).eq("id", input.id)
    : await sb.from("variants").insert(row);
  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function removeVariant(id: string) {
  const sb = await admin();
  const { error } = await sb.from("variants").update({ is_active: false }).eq("id", id);
  if (error) throw new Error(error.message);
  return { ok: true };
}
