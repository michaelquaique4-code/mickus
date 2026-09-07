import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { ProductCard, ProductDetail } from "./products-types";

async function assertStaff(context: { supabase: { from: (t: "user_roles") => any }; userId: string }) {
  const { data } = await context.supabase.from("user_roles").select("role").eq("user_id", context.userId);
  const roles = (data ?? []).map((r: { role: string }) => r.role);
  if (!roles.includes("admin") && !roles.includes("staff")) throw new Error("Forbidden");
  return roles as string[];
}

const nullableNum = z.number().nullable();
const modeSchema = z.enum(["disabled", "optional", "required"]);

export const listAdminProducts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ProductCard[]> => {
    await assertStaff(context as never);
    return (await import("./products-admin.server")).listProducts();
  });

export const getAdminProduct = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ context, data }): Promise<ProductDetail | null> => {
    await assertStaff(context as never);
    return (await import("./products-admin.server")).getProduct(data.id);
  });

export const setProductStatusFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ id: z.string().uuid(), status: z.enum(["live", "draft"]) }).parse(input),
  )
  .handler(async ({ context, data }) => {
    await assertStaff(context as never);
    return (await import("./products-admin.server")).setProductStatus(data.id, data.status);
  });

export const saveProductInfo = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        id: z.string().uuid(),
        name: z.string().trim().min(1).max(120),
        slug: z
          .string()
          .trim()
          .min(1)
          .max(120)
          .regex(/^[a-z0-9-]+$/),
        description: z.string().trim().max(4000).nullable(),
        backgroundColor: z.string().trim().max(30).nullable(),
      })
      .parse(input),
  )
  .handler(async ({ context, data }) => {
    await assertStaff(context as never);
    return (await import("./products-admin.server")).updateProductInfo(data);
  });

export const duplicateProductFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ context, data }) => {
    await assertStaff(context as never);
    return (await import("./products-admin.server")).duplicateProduct(data.id);
  });

export const archiveProductFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ context, data }) => {
    await assertStaff(context as never);
    return (await import("./products-admin.server")).archiveProduct(data.id);
  });

export const patchVariant = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        id: z.string().uuid(),
        priceGhs: z.number().min(0).max(1000000).optional(),
        stockQuantity: z.number().int().min(0).max(999999).optional(),
        unlimitedStock: z.boolean().optional(),
        lowStockThreshold: nullableNum.optional(),
        minOrder: nullableNum.optional(),
        maxOrder: nullableNum.optional(),
        isActive: z.boolean().optional(),
      })
      .parse(input),
  )
  .handler(async ({ context, data }) => {
    await assertStaff(context as never);
    return (await import("./products-admin.server")).updateVariantRow(data);
  });

export const upsertProductOption = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        id: z.string().uuid().nullable(),
        deviceId: z.string().uuid(),
        name: z.string().trim().min(1).max(60),
        values: z.array(z.string().trim().min(1).max(60)).max(30),
        sortOrder: z.number().int().min(0).max(99),
      })
      .parse(input),
  )
  .handler(async ({ context, data }) => {
    await assertStaff(context as never);
    return (await import("./products-admin.server")).saveProductOption(data);
  });

export const removeProductOption = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ context, data }) => {
    await assertStaff(context as never);
    return (await import("./products-admin.server")).deleteProductOption(data.id);
  });

export const upsertDiscountCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        id: z.string().uuid().nullable(),
        deviceId: z.string().uuid(),
        code: z.string().trim().min(2).max(40),
        discountType: z.enum(["fixed", "percentage"]),
        discountValue: z.number().min(0).max(1000000),
        minOrderAmount: nullableNum,
        maxUsePerCustomer: z.number().int().min(1).max(9999).nullable(),
        maxClaims: z.number().int().min(1).max(999999).nullable(),
        startsAt: z.string().trim().max(40).nullable(),
        endsAt: z.string().trim().max(40).nullable(),
        isActive: z.boolean(),
      })
      .parse(input),
  )
  .handler(async ({ context, data }) => {
    await assertStaff(context as never);
    return (await import("./products-admin.server")).saveDiscountCode(data);
  });

export const removeDiscountCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ context, data }) => {
    await assertStaff(context as never);
    return (await import("./products-admin.server")).deleteDiscountCode(data.id);
  });

export const upsertDeliveryZone = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        id: z.string().uuid().nullable(),
        name: z.string().trim().min(2).max(80),
        feeGhs: z.number().min(0).max(100000),
        sortOrder: z.number().int().min(0).max(99),
      })
      .parse(input),
  )
  .handler(async ({ context, data }) => {
    await assertStaff(context as never);
    return (await import("./products-admin.server")).saveDeliveryZone(data);
  });

export const removeDeliveryZone = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ context, data }) => {
    await assertStaff(context as never);
    return (await import("./products-admin.server")).deleteDeliveryZone(data.id);
  });

export const saveAfterPurchase = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        deviceId: z.string().uuid(),
        deliveryAddressMode: modeSchema,
        deliveryNoteMode: modeSchema,
        redirectUrl: z.string().trim().max(400).nullable(),
        successMessage: z.string().trim().max(600).nullable(),
        notificationEmails: z.array(z.string().trim().email().max(160)).max(10),
        splitMode: z.enum(["none", "percentage", "fixed"]),
      })
      .parse(input),
  )
  .handler(async ({ context, data }) => {
    await assertStaff(context as never);
    return (await import("./products-admin.server")).saveProductSettings(data);
  });

export const uploadProductImage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        deviceId: z.string().uuid(),
        fileName: z.string().trim().min(1).max(160),
        contentType: z.enum(["image/jpeg", "image/png", "image/webp", "image/avif"]),
        base64: z.string().min(16).max(14_000_000),
        altText: z.string().trim().max(160).nullable(),
      })
      .parse(input),
  )
  .handler(async ({ context, data }) => {
    await assertStaff(context as never);
    return (await import("./products-admin.server")).addProductImage(data);
  });

export const removeProductImage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ context, data }) => {
    await assertStaff(context as never);
    return (await import("./products-admin.server")).deleteProductImage(data.id);
  });
