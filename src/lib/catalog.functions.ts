import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assertStaff } from "./staff";
import type { DeviceIndexItem } from "./shop-types";
import type {
  CartVariant,
  CheckoutResult,
  DeviceDetail,
  OrderConfirmation,
  SeriesDetail,
  SeriesSummary,
} from "./catalog-types";
import type { AdminOrder, AdminSeries, StoreOverview } from "./catalog-admin.server";

const specSchema = z
  .array(z.object({ label: z.string().trim().max(60), value: z.string().trim().max(160) }))
  .max(20);

const checkoutSchema = z.object({
  customer: z.object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().email().max(120),
    phone: z.string().trim().min(7).max(24),
    address: z.string().trim().min(5).max(240),
    city: z.string().trim().max(80).default(""),
    notes: z.string().trim().max(400).default(""),
  }),
  lines: z
    .array(z.object({ variantId: z.string().uuid(), qty: z.number().int().min(1).max(10) }))
    .min(1)
    .max(20),
  origin: z.string().trim().url().max(200),
});

const seriesSchema = z.object({
  id: z.string().uuid().nullable(),
  name: z.string().trim().min(1).max(80),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(/^[a-z0-9-]+$/),
  tagline: z.string().trim().max(160).nullable(),
  heroImageUrl: z.string().trim().max(400).nullable(),
  sortOrder: z.number().int().min(0).max(999),
  isActive: z.boolean(),
});

const deviceSchema = z.object({
  id: z.string().uuid().nullable(),
  seriesId: z.string().uuid(),
  name: z.string().trim().min(1).max(120),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .regex(/^[a-z0-9-]+$/),
  description: z.string().trim().max(600).nullable(),
  sortOrder: z.number().int().min(0).max(999),
  isActive: z.boolean(),
  specSheet: specSchema,
  imageUrl: z.string().trim().max(400).nullable(),
});

const variantSchema = z.object({
  id: z.string().uuid().nullable(),
  deviceId: z.string().uuid(),
  condition: z.enum(["new", "used"]),
  storageLabel: z.string().trim().max(40).nullable(),
  storageGb: z.number().int().min(0).max(8192).nullable(),
  simType: z.enum(["physical", "esim"]).nullable(),
  modelVariant: z.string().trim().max(60).nullable(),
  priceGhs: z.number().min(0).max(1000000),
  stockQuantity: z.number().int().min(0).max(9999),
  isActive: z.boolean(),
});

/* ---------- public storefront ---------- */

export const getDeviceIndex = createServerFn({ method: "GET" }).handler(
  async (): Promise<DeviceIndexItem[]> => (await import("./catalog.server")).listDeviceIndex(),
);

export const getSeriesList = createServerFn({ method: "GET" }).handler(
  async (): Promise<SeriesSummary[]> => (await import("./catalog.server")).listSeries(),
);

export const getSeries = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => z.object({ slug: z.string().trim().max(80) }).parse(input))
  .handler(async ({ data }): Promise<SeriesDetail | null> =>
    (await import("./catalog.server")).getSeriesDetail(data.slug),
  );

export const getDevice = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) =>
    z
      .object({ seriesSlug: z.string().trim().max(80), deviceSlug: z.string().trim().max(120) })
      .parse(input),
  )
  .handler(async ({ data }): Promise<DeviceDetail | null> =>
    (await import("./catalog.server")).getDeviceDetail(data.seriesSlug, data.deviceSlug),
  );

export const getCartLines = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z.object({ ids: z.array(z.string().uuid()).max(30) }).parse(input),
  )
  .handler(async ({ data }): Promise<CartVariant[]> =>
    (await import("./catalog.server")).getCartVariants(data.ids),
  );

export const startCheckout = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => checkoutSchema.parse(input))
  .handler(async ({ data }): Promise<CheckoutResult> => {
    (await import("./rate-limit.server")).rateLimit("checkout", 10, 10 * 60_000);
    return (await import("./catalog.server")).createCheckout(data);
  });

export const confirmPayment = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z.object({ reference: z.string().trim().min(4).max(120) }).parse(input),
  )
  .handler(async ({ data }): Promise<OrderConfirmation | null> => {
    (await import("./rate-limit.server")).rateLimit("confirm-payment", 30, 10 * 60_000);
    return (await import("./catalog.server")).verifyPayment(data.reference);
  });

/* ---------- store admin ---------- */

export const getStoreOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<StoreOverview> => {
    await assertStaff(context as never);
    return (await import("./catalog-admin.server")).loadStoreOverview();
  });

export const getAdminCatalog = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<AdminSeries[]> => {
    await assertStaff(context as never);
    return (await import("./catalog-admin.server")).loadAdminCatalog();
  });

export const getAdminOrders = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ status: z.string().trim().max(30).nullable() }).parse(input),
  )
  .handler(async ({ context, data }): Promise<AdminOrder[]> => {
    await assertStaff(context as never);
    return (await import("./catalog-admin.server")).listAdminOrders(data.status);
  });

export const updateOrderStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        id: z.string().uuid(),
        status: z.enum(["pending", "processing", "shipped", "delivered", "cancelled"]),
      })
      .parse(input),
  )
  .handler(async ({ context, data }) => {
    await assertStaff(context as never);
    return (await import("./catalog-admin.server")).setOrderStatus(data.id, data.status);
  });

export const upsertSeries = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => seriesSchema.parse(input))
  .handler(async ({ context, data }) => {
    await assertStaff(context as never);
    return (await import("./catalog-admin.server")).saveSeries(data);
  });

export const upsertDevice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => deviceSchema.parse(input))
  .handler(async ({ context, data }) => {
    await assertStaff(context as never);
    return (await import("./catalog-admin.server")).saveDevice(data);
  });

export const upsertVariant = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => variantSchema.parse(input))
  .handler(async ({ context, data }) => {
    await assertStaff(context as never);
    return (await import("./catalog-admin.server")).saveVariant(data);
  });

export const deactivateVariant = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ context, data }) => {
    await assertStaff(context as never);
    return (await import("./catalog-admin.server")).removeVariant(data.id);
  });
