import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assertStaff, getRoles } from "./staff";
import type { CustomerEstimate, EstimatorCatalog, SubmittedQuote } from "./tradein-types";

const deviceSchema = z.object({
  deviceModelId: z.string().uuid(),
  storageGb: z.number().int().positive().max(4096),
  color: z.string().trim().max(60).default(""),
  conditionCodes: z.array(z.string().trim().max(60)).max(30),
  batteryHealthPct: z.number().int().min(1).max(100).nullable(),
  batteryReplaced: z.enum(["yes", "no", "unsure"]),
});

const estimateSchema = z.object({
  devices: z.array(deviceSchema).min(1).max(5),
  targetDeviceId: z.string().uuid().nullable(),
  payoutMode: z.enum(["store_credit", "cash", "upgrade"]),
});

const bookSchema = estimateSchema.extend({
  contact: z.object({
    name: z.string().trim().min(2).max(80),
    phone: z.string().trim().min(7).max(24),
    whatsapp: z.string().trim().max(24).nullable(),
  }),
});

export const getTradeInCatalog = createServerFn({ method: "GET" }).handler(
  async (): Promise<EstimatorCatalog> => {
    const { loadCatalog } = await import("./tradein.server");
    return loadCatalog();
  },
);

export const getEstimate = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => estimateSchema.parse(input))
  .handler(async ({ data }): Promise<CustomerEstimate> => {
    (await import("./rate-limit.server")).rateLimit("trade-in-estimate", 40, 10 * 60_000);
    const { computeEstimate } = await import("./tradein.server");
    const result = await computeEstimate(data);
    // Only the customer-safe slice ever leaves the server.
    return result.customer;
  });

export const bookTradeIn = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => bookSchema.parse(input))
  .handler(async ({ data }): Promise<SubmittedQuote> => {
    (await import("./rate-limit.server")).rateLimit("trade-in-book", 5, 10 * 60_000);
    const { persistQuote } = await import("./tradein.server");
    const { contact, ...estimateInput } = data;
    return persistQuote(estimateInput, contact);
  });

/* ------------------------------ admin console ----------------------------- */

export const getAdminOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertStaff(context as never);
    const supabase = context.supabase;
    const [quotes, models, market, repairs, rules, overrides] = await Promise.all([
      supabase
        .from("quotes")
        .select(
          "id, quote_number, customer_name, customer_phone, payout_mode, status, calculated_offer_ghs, published_customer_price_ghs, usd_to_ghs, target_new_device_label, expires_at, created_at, breakdown, market_value_snapshot",
        )
        .order("created_at", { ascending: false })
        .limit(100),
      supabase
        .from("device_models")
        .select(
          "id, brand, family, model_name, release_date, original_msrp_usd, storage_options, is_active",
        )
        .order("brand")
        .order("release_date", { ascending: false }),
      supabase
        .from("market_values")
        .select(
          "id, device_model_id, storage_gb, apple_benchmark_usd, ghana_market_value_ghs, ghana_market_source, effective_date",
        )
        .order("effective_date", { ascending: false })
        .limit(300),
      supabase
        .from("repair_costs")
        .select("id, device_model_id, repair_type, cost_ghs, vendor, updated_at")
        .order("updated_at", { ascending: false })
        .limit(300),
      supabase
        .from("business_rules")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(20),
      supabase
        .from("manager_overrides")
        .select("id, quote_id, original_offer, approved_offer, reason, lost_margin, created_at")
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

    return {
      quotes: quotes.data ?? [],
      models: models.data ?? [],
      market: market.data ?? [],
      repairs: repairs.data ?? [],
      rules: rules.data ?? [],
      overrides: overrides.data ?? [],
    };
  });

export const getQuoteDetail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ quoteId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertStaff(context as never);
    const [quote, devices] = await Promise.all([
      context.supabase.from("quotes").select("*").eq("id", data.quoteId).maybeSingle(),
      context.supabase.from("trade_in_devices").select("*").eq("quote_id", data.quoteId),
    ]);
    return { quote: quote.data, devices: devices.data ?? [] };
  });

export const setQuoteStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        quoteId: z.string().uuid(),
        status: z.enum(["draft", "submitted", "verified", "accepted", "declined", "expired"]),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertStaff(context as never);
    const { error } = await context.supabase
      .from("quotes")
      .update({ status: data.status })
      .eq("id", data.quoteId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const saveMarketValue = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        deviceModelId: z.string().uuid(),
        storageGb: z.number().int().positive(),
        ghanaMarketValueGhs: z.number().positive().max(1_000_000),
        appleBenchmarkUsd: z.number().nonnegative().max(100_000).nullable(),
        source: z.string().trim().max(120).nullable(),
        notes: z.string().trim().max(400).nullable(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertStaff(context as never);
    const { error } = await context.supabase.from("market_values").insert({
      device_model_id: data.deviceModelId,
      storage_gb: data.storageGb,
      ghana_market_value_ghs: data.ghanaMarketValueGhs,
      apple_benchmark_usd: data.appleBenchmarkUsd,
      ghana_market_source: data.source,
      notes: data.notes,
      created_by: context.userId,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const saveRepairCost = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        deviceModelId: z.string().uuid(),
        repairType: z.string().trim().min(2).max(60),
        costGhs: z.number().nonnegative().max(500_000),
        vendor: z.string().trim().max(120).nullable(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertStaff(context as never);
    const { error } = await context.supabase.from("repair_costs").insert({
      device_model_id: data.deviceModelId,
      repair_type: data.repairType,
      cost_ghs: data.costGhs,
      vendor: data.vendor,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const saveDeviceModel = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        brand: z.string().trim().min(2).max(40),
        family: z.string().trim().min(2).max(60),
        modelName: z.string().trim().min(2).max(80),
        releaseDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        originalMsrpUsd: z.number().nonnegative().max(100_000),
        storageOptions: z.array(z.number().int().positive()).min(1).max(8),
        colors: z.array(z.string().trim().max(40)).max(12),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertStaff(context as never);
    const { error } = await context.supabase.from("device_models").insert({
      brand: data.brand,
      family: data.family,
      model_name: data.modelName,
      release_date: data.releaseDate,
      original_msrp_usd: data.originalMsrpUsd,
      storage_options: data.storageOptions as never,
      colors: data.colors as never,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const toggleDeviceModel = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ id: z.string().uuid(), isActive: z.boolean() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertStaff(context as never);
    const { error } = await context.supabase
      .from("device_models")
      .update({ is_active: data.isActive })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const saveBusinessRules = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        versionLabel: z.string().trim().min(2).max(60),
        marginByAgeTier: z.record(z.string(), z.number()),
        conditionDeductions: z.record(z.string(), z.number()),
        storageUplift: z.record(z.string(), z.number()),
        batteryDegradationCurve: z.record(z.string(), z.array(z.number()).length(2)),
        warrantyReservePct: z.number().min(0).max(1),
        targetRoiPct: z.number().min(0).max(2),
        inventoryAdjustmentPct: z.number().min(0).max(1),
        cashOutRate: z.number().min(0.1).max(1.5),
        storeCreditRate: z.number().min(0.1).max(1.5),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const roles = await getRoles(context as never);
    if (!roles.includes("admin")) throw new Error("Only admins can change pricing rules.");

    const { data: previous, error: deactivateError } = await context.supabase
      .from("business_rules")
      .update({ is_active: false })
      .eq("is_active", true)
      .select("id");
    if (deactivateError) throw new Error(deactivateError.message);

    const { error } = await context.supabase.from("business_rules").insert({
      version_label: data.versionLabel,
      margin_by_age_tier: data.marginByAgeTier as never,
      condition_deductions: data.conditionDeductions as never,
      storage_uplift: data.storageUplift as never,
      battery_degradation_curve: data.batteryDegradationCurve as never,
      warranty_reserve_pct: data.warrantyReservePct,
      target_roi_pct: data.targetRoiPct,
      inventory_adjustment_pct: data.inventoryAdjustmentPct,
      cash_out_rate: data.cashOutRate,
      store_credit_rate: data.storeCreditRate,
      is_active: true,
      created_by: context.userId,
    });
    if (error) {
      // Without an active rule set every trade-in estimate fails, so put the previous one back.
      const ids = (previous ?? []).map((r) => r.id);
      if (ids.length)
        await context.supabase.from("business_rules").update({ is_active: true }).in("id", ids);
      throw new Error(error.message);
    }
    return { ok: true };
  });

export const logManagerOverride = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        quoteId: z.string().uuid(),
        originalOffer: z.number().nonnegative(),
        approvedOffer: z.number().nonnegative().max(1_000_000),
        reason: z.string().trim().min(5).max(400),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertStaff(context as never);
    const { error } = await context.supabase.from("manager_overrides").insert({
      quote_id: data.quoteId,
      staff_id: context.userId,
      approved_by: context.userId,
      original_offer: data.originalOffer,
      approved_offer: data.approvedOffer,
      reason: data.reason,
      lost_margin: Math.max(0, data.approvedOffer - data.originalOffer),
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const getMyAccess = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId);
    const roles = (data ?? []).map((r: { role: string }) => r.role);
    return { roles, isStaff: roles.length > 0, isAdmin: roles.includes("admin") };
  });
