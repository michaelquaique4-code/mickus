// SERVER ONLY. Holds the entire trade-in calculation pipeline.
// None of this may ever reach a browser bundle.
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type {
  EstimateInput,
  EstimatorCatalog,
  CustomerEstimate,
  TradeInDeviceInput,
} from "./tradein-types";

type RuleRow = {
  id: string;
  version_label: string;
  margin_by_age_tier: Record<string, number>;
  condition_deductions: Record<string, number>;
  storage_uplift: Record<string, number>;
  battery_degradation_curve: Record<string, [number, number]>;
  warranty_reserve_pct: number;
  target_roi_pct: number;
  inventory_adjustment_pct: number;
  cash_out_rate: number;
  store_credit_rate: number;
};

export type BreakdownLine = { label: string; amountGhs: number; kind: "base" | "deduction" };

export type InternalDeviceResult = {
  label: string;
  deviceModelId: string;
  storageGb: number;
  color: string;
  conditionCodes: string[];
  batteryHealthPct: number | null;
  batteryReplaced: string;
  grade: string;
  marketValueGhs: number;
  marketValueId: string | null;
  benchmarkUsd: number | null;
  lines: BreakdownLine[];
  finalGhs: number;
  finalUsd: number;
  authenticityFlag:
    "genuine_likely" | "replacement_likely" | "replacement_confirmed" | "unverified";
  authenticityNote: string | null;
};

export type InternalEstimate = {
  rules: RuleRow;
  usdToGhs: number;
  exchangeRateId: string | null;
  devices: InternalDeviceResult[];
  combinedGhs: number;
  payoutRate: number;
  payoutGhs: number;
  targetLabel: string | null;
  targetPriceGhs: number | null;
  customer: CustomerEstimate;
};

const RANGE_SPREAD = 0.06;

export function round2(n: number) {
  return Math.round(n * 100) / 100;
}

export function ageYears(releaseDate: string) {
  const ms = Date.now() - new Date(releaseDate).getTime();
  return Math.max(0, ms / (365.25 * 24 * 3600 * 1000));
}

export function ageTierKey(years: number) {
  if (years < 1) return "0-1yr";
  if (years < 2) return "1-2yr";
  if (years < 3) return "2-3yr";
  if (years < 4) return "3-4yr";
  return "4yr+";
}

export function expectedBatteryRange(
  curve: Record<string, [number, number]>,
  years: number,
): [number, number] {
  const yr = Math.max(1, Math.ceil(years));
  if (yr <= 4) return curve[String(yr)] ?? curve["5"] ?? [70, 83];
  const base = curve["5"] ?? [70, 83];
  const extra = (yr - 5) * 2.5;
  return [Math.max(40, base[0] - extra), Math.max(45, base[1] - extra)];
}

export async function loadCatalog(): Promise<EstimatorCatalog> {
  const [devices, conditions] = await Promise.all([
    supabaseAdmin
      .from("device_models")
      .select("id, brand, family, model_name, release_date, storage_options, colors")
      .eq("is_active", true)
      .order("brand")
      .order("release_date", { ascending: false }),
    supabaseAdmin
      .from("condition_options")
      .select("id, code, label_customer_facing, helper_text, category, group_key, sort_order")
      .eq("is_active", true)
      .order("sort_order"),
  ]);

  return {
    devices: (devices.data ?? []).map((d) => ({
      id: d.id,
      brand: d.brand,
      family: d.family,
      model_name: d.model_name,
      release_date: d.release_date,
      storage_options: (d.storage_options as number[]) ?? [],
      colors: (d.colors as string[]) ?? [],
    })),
    conditions: (conditions.data ?? []).map((c) => ({
      id: c.id,
      code: c.code,
      label: c.label_customer_facing,
      helper: c.helper_text,
      category: c.category,
      group_key: c.group_key,
    })),
  };
}

async function activeRules(): Promise<RuleRow> {
  const { data, error } = await supabaseAdmin
    .from("business_rules")
    .select("*")
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error || !data) throw new Error("Pricing rules are not configured yet.");
  return data as unknown as RuleRow;
}

async function latestRate() {
  const { data } = await supabaseAdmin
    .from("exchange_rates")
    .select("id, usd_to_ghs")
    .order("captured_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return { id: data?.id ?? null, rate: Number(data?.usd_to_ghs ?? 12.4) };
}

function gradeFor(
  codes: string[],
  options: Map<string, { type: string; value: number; category: string }>,
) {
  const issues = codes.filter((c) => {
    const o = options.get(c);
    return o && o.type !== "grade_floor";
  });
  if (issues.length >= 3) return "faulty";
  if (issues.length >= 1) return "fair";
  if (codes.includes("looks_new")) return "excellent";
  return "good";
}

/** Lowest live shop price for a model (new units first), or null when the shop doesn't list it. */
async function shopPriceFor(modelName: string): Promise<number | null> {
  const { data: device } = await supabaseAdmin
    .from("devices")
    .select("id")
    .eq("name", modelName)
    .eq("is_active", true)
    .eq("status", "live")
    .limit(1)
    .maybeSingle();
  if (!device) return null;
  const { data: variants } = await supabaseAdmin
    .from("variants")
    .select("price_ghs, condition")
    .eq("device_id", device.id)
    .eq("is_active", true)
    .order("price_ghs");
  const rows = variants ?? [];
  const pool = rows.some((r) => r.condition === "new")
    ? rows.filter((r) => r.condition === "new")
    : rows;
  return pool[0] ? Number(pool[0].price_ghs) : null;
}

export async function computeEstimate(input: EstimateInput): Promise<InternalEstimate> {
  const rules = await activeRules();
  const { id: exchangeRateId, rate: usdToGhs } = await latestRate();

  const modelIds = Array.from(
    new Set([...input.devices.map((d) => d.deviceModelId), input.targetDeviceId].filter(Boolean)),
  ) as string[];

  const [{ data: models }, { data: optionRows }] = await Promise.all([
    supabaseAdmin
      .from("device_models")
      .select("id, brand, model_name, release_date, original_msrp_usd")
      .in("id", modelIds),
    supabaseAdmin
      .from("condition_options")
      .select("code, internal_deduction_type, internal_deduction_value, repair_type, category"),
  ]);

  const modelMap = new Map((models ?? []).map((m) => [m.id, m]));
  const optionMap = new Map(
    (optionRows ?? []).map((o) => [
      o.code,
      {
        type: o.internal_deduction_type,
        value: Number(o.internal_deduction_value),
        repairType: o.repair_type,
        category: o.category,
      },
    ]),
  );

  const [{ data: marketRows }, { data: repairRows }] = await Promise.all([
    supabaseAdmin
      .from("market_values")
      .select(
        "id, device_model_id, storage_gb, ghana_market_value_ghs, ghana_market_source, apple_benchmark_usd, effective_date",
      )
      .in("device_model_id", modelIds)
      .order("effective_date", { ascending: false }),
    supabaseAdmin
      .from("repair_costs")
      .select("device_model_id, repair_type, cost_ghs")
      .in("device_model_id", modelIds),
  ]);

  type MarketRow = NonNullable<typeof marketRows>[number];
  const latestMarket = new Map<string, MarketRow>();
  for (const row of marketRows ?? []) {
    const key = `${row.device_model_id}:${row.storage_gb}`;
    if (!latestMarket.has(key)) latestMarket.set(key, row);
  }
  const repairMap = new Map(
    (repairRows ?? []).map((r) => [`${r.device_model_id}:${r.repair_type}`, Number(r.cost_ghs)]),
  );

  const devices: InternalDeviceResult[] = input.devices.map((d) =>
    priceDevice(d, { rules, modelMap, optionMap, latestMarket, repairMap, usdToGhs }),
  );

  const combinedGhs = round2(devices.reduce((sum, d) => sum + d.finalGhs, 0));
  const payoutRate =
    input.payoutMode === "cash" ? Number(rules.cash_out_rate) : Number(rules.store_credit_rate);
  const payoutGhs = round2(combinedGhs * payoutRate);

  let targetLabel: string | null = null;
  let targetPriceGhs: number | null = null;
  if (input.targetDeviceId) {
    const model = modelMap.get(input.targetDeviceId);
    if (model) {
      targetLabel = `${model.brand} ${model.model_name}`;
      const candidates = (marketRows ?? []).filter((r) => r.device_model_id === model.id);
      const best = candidates[0];
      // Prefer what the shop actually charges for that model; fall back to a markup on market value.
      const shopPrice = await shopPriceFor(model.model_name);
      targetPriceGhs =
        shopPrice ?? (best ? round2(Number(best.ghana_market_value_ghs) * 1.55) : null);
    }
  }

  const customer: CustomerEstimate = {
    devices: devices.map((d) => ({
      label: d.label,
      lowGhs: round2(d.finalGhs * payoutRate * (1 - RANGE_SPREAD)),
      highGhs: round2(d.finalGhs * payoutRate * (1 + RANGE_SPREAD)),
      lowUsd: round2((d.finalGhs * payoutRate * (1 - RANGE_SPREAD)) / usdToGhs),
      highUsd: round2((d.finalGhs * payoutRate * (1 + RANGE_SPREAD)) / usdToGhs),
    })),
    combinedGhs: payoutGhs,
    combinedUsd: round2(payoutGhs / usdToGhs),
    targetLabel,
    targetPriceGhs,
    targetPriceUsd: targetPriceGhs === null ? null : round2(targetPriceGhs / usdToGhs),
    deltaGhs: targetPriceGhs === null ? null : round2(targetPriceGhs - payoutGhs),
    deltaUsd: targetPriceGhs === null ? null : round2((targetPriceGhs - payoutGhs) / usdToGhs),
    payoutMode: input.payoutMode,
  };

  return {
    rules,
    usdToGhs,
    exchangeRateId,
    devices,
    combinedGhs,
    payoutRate,
    payoutGhs,
    targetLabel,
    targetPriceGhs,
    customer,
  };
}

type PricingModel = {
  id: string;
  brand: string;
  model_name: string;
  release_date: string;
  original_msrp_usd: number | null;
};
type PricingOption = {
  type: string;
  value: number;
  repairType: string | null;
  category: string;
};
type PricingMarketRow = {
  id: string;
  device_model_id: string;
  storage_gb: number;
  ghana_market_value_ghs: number;
  ghana_market_source: string | null;
  apple_benchmark_usd: number | null;
  effective_date: string;
};

/** Market rows whose value is Apple's published Trade In figure (US$) converted to cedis. */
export const APPLE_SOURCE_PREFIX = "Apple Trade In";
const isAppleBased = (row?: { ghana_market_source: string | null }) =>
  (row?.ghana_market_source ?? "").startsWith(APPLE_SOURCE_PREFIX);

function priceDevice(
  d: TradeInDeviceInput,
  ctx: {
    rules: RuleRow;
    modelMap: Map<string, PricingModel>;
    optionMap: Map<string, PricingOption>;
    latestMarket: Map<string, PricingMarketRow>;
    repairMap: Map<string, number>;
    usdToGhs: number;
  },
): InternalDeviceResult {
  const { rules, modelMap, optionMap, latestMarket, repairMap, usdToGhs } = ctx;
  const model = modelMap.get(d.deviceModelId);
  if (!model) throw new Error("Unknown device.");

  const marketRow = latestMarket.get(`${d.deviceModelId}:${d.storageGb}`);
  const appleBased = isAppleBased(marketRow);
  // Apple's figure is in US$, so convert at today's rate instead of trusting the cedi value stored when it was loaded.
  const marketValue =
    appleBased && marketRow?.apple_benchmark_usd
      ? round2(Number(marketRow.apple_benchmark_usd) * usdToGhs)
      : Number(marketRow?.ghana_market_value_ghs ?? 0);
  const lines: BreakdownLine[] = [
    {
      label: appleBased ? "Apple Trade In value (converted to cedis)" : "Market value",
      amountGhs: round2(marketValue),
      kind: "base",
    },
  ];

  const grade = gradeFor(d.conditionCodes, optionMap);
  // Apple's "up to" figure is for a device in top condition, so scale our grade table so the best
  // grade pays Apple's full figure and the others keep the same proportions.
  const topGrade = Number(rules.condition_deductions["excellent"] ?? 1) || 1;
  const rawMultiplier = Number(rules.condition_deductions[grade] ?? 0.75);
  const gradeMultiplier = appleBased ? Math.min(1, rawMultiplier / topGrade) : rawMultiplier;
  const afterGrade = marketValue * gradeMultiplier;
  lines.push({
    label: "Condition adjustment",
    amountGhs: -round2(marketValue - afterGrade),
    kind: "deduction",
  });

  // Apple's figure already reflects the best configuration, so no storage uplift on top of it.
  const uplift = appleBased ? 0 : Number(rules.storage_uplift[String(d.storageGb)] ?? 0);
  const afterStorage = afterGrade * (1 + uplift);
  if (uplift > 0) {
    lines.push({
      label: `Storage uplift (${d.storageGb}GB)`,
      amountGhs: round2(afterStorage - afterGrade),
      kind: "base",
    });
  }

  let value = afterStorage;

  for (const code of d.conditionCodes) {
    const opt = optionMap.get(code);
    if (!opt) continue;
    if (opt.type === "repair" && opt.repairType) {
      const cost = repairMap.get(`${d.deviceModelId}:${opt.repairType}`) ?? 0;
      if (cost > 0) {
        value -= cost;
        lines.push({
          label: `${opt.repairType.replace(/_/g, " ")} repair`,
          amountGhs: -round2(cost),
          kind: "deduction",
        });
      }
    } else if (opt.type === "percent") {
      const cut = marketValue * opt.value;
      value -= cut;
      lines.push({ label: `Fault adjustment`, amountGhs: -round2(cut), kind: "deduction" });
    }
  }

  // Weak battery gets the battery replacement cost taken off.
  if (d.batteryHealthPct !== null && d.batteryHealthPct < 80) {
    const cost = repairMap.get(`${d.deviceModelId}:battery`) ?? 0;
    if (cost > 0) {
      value -= cost;
      lines.push({ label: "Battery replacement", amountGhs: -round2(cost), kind: "deduction" });
    }
  }

  const years = ageYears(model.release_date);

  if (!appleBased) {
    const inventory = marketValue * Number(rules.inventory_adjustment_pct);
    value -= inventory;
    lines.push({ label: "Inventory adjustment", amountGhs: -round2(inventory), kind: "deduction" });

    const warranty = marketValue * Number(rules.warranty_reserve_pct);
    value -= warranty;
    lines.push({ label: "Warranty reserve", amountGhs: -round2(warranty), kind: "deduction" });

    const marginPct = Number(rules.margin_by_age_tier[ageTierKey(years)] ?? 0.15);
    const margin = marketValue * marginPct + marketValue * Number(rules.target_roi_pct) * 0.25;
    value -= margin;
    lines.push({ label: "Target profit", amountGhs: -round2(margin), kind: "deduction" });
  }

  const finalGhs = Math.max(0, round2(value));

  const [lo, hi] = expectedBatteryRange(rules.battery_degradation_curve, years);
  let flag: InternalDeviceResult["authenticityFlag"] = "unverified";
  let note: string | null = null;
  if (d.batteryReplaced === "yes") {
    flag = "replacement_confirmed";
    note = "Customer confirmed a battery or screen replacement.";
  } else if (d.batteryHealthPct !== null) {
    if (d.batteryHealthPct > hi + 2) {
      flag = "replacement_likely";
      note = `Reported ${d.batteryHealthPct}% battery health on a ${years.toFixed(1)}-year-old device — expected range ${lo}–${hi}%. Verify part genuineness (Settings → Battery Health → Part Genuinity) during physical inspection.`;
    } else {
      flag = "genuine_likely";
      note = `Reported ${d.batteryHealthPct}% sits within the expected ${lo}–${hi}% range for this age.`;
    }
  }

  return {
    label: `${model.brand} ${model.model_name} ${d.storageGb}GB`,
    deviceModelId: d.deviceModelId,
    storageGb: d.storageGb,
    color: d.color,
    conditionCodes: d.conditionCodes,
    batteryHealthPct: d.batteryHealthPct,
    batteryReplaced: d.batteryReplaced,
    grade,
    marketValueGhs: round2(marketValue),
    marketValueId: marketRow?.id ?? null,
    benchmarkUsd: marketRow?.apple_benchmark_usd ? Number(marketRow.apple_benchmark_usd) : null,
    lines,
    finalGhs,
    finalUsd: round2(finalGhs / usdToGhs),
    authenticityFlag: flag,
    authenticityNote: note,
  };
}

export async function persistQuote(
  input: EstimateInput,
  contact: { name: string; phone: string; whatsapp: string | null },
) {
  const est = await computeEstimate(input);

  const { data: quote, error } = await supabaseAdmin
    .from("quotes")
    .insert({
      customer_name: contact.name,
      customer_phone: contact.phone,
      customer_whatsapp: contact.whatsapp,
      devices: est.devices.map((d) => ({
        label: d.label,
        storage_gb: d.storageGb,
        color: d.color,
        grade: d.grade,
      })) as never,
      target_new_device_id: input.targetDeviceId,
      target_new_device_label: est.targetLabel,
      target_new_device_price_ghs: est.targetPriceGhs,
      payout_mode: input.payoutMode,
      market_value_snapshot: {
        devices: est.devices.map((d) => ({
          device_model_id: d.deviceModelId,
          market_value_id: d.marketValueId,
          market_value_ghs: d.marketValueGhs,
          benchmark_usd: d.benchmarkUsd,
        })),
      } as never,
      breakdown: {
        payout_rate: est.payoutRate,
        devices: est.devices.map((d) => ({
          label: d.label,
          grade: d.grade,
          lines: d.lines,
          final_ghs: d.finalGhs,
        })),
      } as never,
      business_rules_version: est.rules.id,
      exchange_rate_id: est.exchangeRateId,
      usd_to_ghs: est.usdToGhs,
      calculated_offer_ghs: est.combinedGhs,
      calculated_offer_usd: round2(est.combinedGhs / est.usdToGhs),
      published_customer_price_ghs: est.payoutGhs,
      published_customer_price_usd: round2(est.payoutGhs / est.usdToGhs),
      status: "submitted",
    })
    .select("quote_number, expires_at, id")
    .single();

  if (error || !quote) throw new Error("Could not save your booking. Please try again.");

  const { error: devicesError } = await supabaseAdmin.from("trade_in_devices").insert(
    est.devices.map((d) => ({
      quote_id: quote.id,
      device_model_id: d.deviceModelId,
      device_label: d.label,
      storage_gb: d.storageGb,
      color: d.color,
      condition_answers: { codes: d.conditionCodes } as never,
      reported_battery_health_pct: d.batteryHealthPct,
      battery_replaced_answer: d.batteryReplaced,
      battery_authenticity_flag: d.authenticityFlag,
      authenticity_note: d.authenticityNote,
      breakdown: { grade: d.grade, lines: d.lines } as never,
      estimated_value_ghs: d.finalGhs,
      estimated_value_usd: d.finalUsd,
    })),
  );
  if (devicesError) {
    // A quote with no device rows is useless to staff, so undo it instead of confirming a half-saved booking.
    await supabaseAdmin.from("quotes").delete().eq("id", quote.id);
    throw new Error("Could not save your booking. Please try again.");
  }

  return {
    quoteNumber: quote.quote_number,
    expiresAt: quote.expires_at,
    publishedGhs: est.payoutGhs,
    publishedUsd: round2(est.payoutGhs / est.usdToGhs),
  };
}
