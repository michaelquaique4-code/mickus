// SERVER ONLY — AI product finder.
import { createOpenAI } from "@ai-sdk/openai";
import { streamText } from "ai";
import type { FinderPick, FinderResult } from "./finder-types";

type Row = {
  variantId: string;
  deviceName: string;
  seriesSlug: string;
  deviceSlug: string;
  condition: string;
  storage: string | null;
  priceGhs: number;
  imageUrl: string | null;
};

async function loadCatalog(): Promise<Row[]> {
  const { supabaseAdmin: sb } = await import("@/integrations/supabase/client.server");
  const [{ data: devices }, { data: series }, { data: variants }, { data: images }] =
    await Promise.all([
      sb
        .from("devices")
        .select("id, name, slug, series_id")
        .eq("is_active", true)
        .eq("status", "live"),
      sb.from("series").select("id, slug").eq("is_active", true),
      sb
        .from("variants")
        .select(
          "id, device_id, condition, storage_label, model_variant, price_ghs, stock_quantity, unlimited_stock",
        )
        .eq("is_active", true),
      sb
        .from("product_images")
        .select("device_id, image_url, sort_order")
        .order("sort_order")
        .limit(2000),
    ]);
  const seriesSlug = new Map((series ?? []).map((s) => [s.id, s.slug]));
  const deviceMap = new Map((devices ?? []).map((d) => [d.id, d]));
  const img = new Map<string, string>();
  for (const i of images ?? []) if (!img.has(i.device_id)) img.set(i.device_id, i.image_url);

  const rows: Row[] = [];
  for (const v of variants ?? []) {
    const d = deviceMap.get(v.device_id);
    if (!d || !seriesSlug.has(d.series_id)) continue;
    if (!v.unlimited_stock && v.stock_quantity < 1) continue;
    rows.push({
      variantId: v.id,
      deviceName: d.name,
      seriesSlug: seriesSlug.get(d.series_id)!,
      deviceSlug: d.slug,
      condition: v.condition,
      storage: [v.model_variant, v.storage_label].filter(Boolean).join(" ") || null,
      priceGhs: Number(v.price_ghs),
      imageUrl: img.get(d.id) ?? null,
    });
  }
  return rows;
}

export async function recommendProducts(need: string): Promise<FinderResult> {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) return { picks: [], summary: "", error: "The product finder isn't set up yet." };

  const catalog = await loadCatalog();
  if (!catalog.length) return { picks: [], summary: "Nothing is in stock right now.", error: null };

  const list = catalog
    .map(
      (r, i) =>
        `${i + 1}. ${r.deviceName} | ${r.condition === "used" ? "UK used" : "new"} | ${r.storage ?? "-"} | GHS ${r.priceGhs}`,
    )
    .join("\n");

  const provider = createOpenAI({
    baseURL: "https://ai.gateway.lovable.dev/v1",
    apiKey,
    headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
  });

  try {
    const result = streamText({
      model: provider.responses("openai/gpt-6-astra"),
      system:
        "You are a friendly shop assistant for M.tech Electronics in Ghana. Recommend ONLY items from the numbered catalog. " +
        'Reply with JSON only: {"summary": string (one short sentence), "picks": [{"n": number (catalog line number), "reason": string (max 30 words, plain and specific)}]}. ' +
        "Give at most 3 picks, best first. Respect budget and new/UK used preferences. If nothing fits, return an empty picks array and say so in summary, mentioning the closest option.",
      prompt: `Catalog:\n${list}\n\nShopper needs: ${need}`,
      providerOptions: {
        openai: {
          store: false,
          forceReasoning: true,
          reasoningEffort: "low",
          reasoningSummary: "auto",
          include: ["reasoning.encrypted_content"],
        },
      },
    });
    const text = await result.text;
    const json = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)) as {
      summary?: string;
      picks?: { n: number; reason: string }[];
    };
    const seen = new Set<number>();
    const picks: FinderPick[] = [];
    for (const p of json.picks ?? []) {
      const n = Number(p.n);
      const row = catalog[n - 1];
      if (!row || seen.has(n)) continue;
      seen.add(n);
      picks.push({ ...row, reason: String(p.reason ?? "").slice(0, 240) });
      if (picks.length === 3) break;
    }
    return { picks, summary: String(json.summary ?? "").slice(0, 300), error: null };
  } catch (e) {
    const status = (e as { statusCode?: number })?.statusCode;
    console.error("finder error", status, e);
    if (status === 402 || status === 403)
      return {
        picks: [],
        summary: "",
        error:
          "The product finder is paused right now. Message us on WhatsApp and we'll help you choose.",
      };
    if (status === 429)
      return {
        picks: [],
        summary: "",
        error: "Lots of people are asking right now — try again in a minute.",
      };
    return {
      picks: [],
      summary: "",
      error: "Couldn't get recommendations just now. Please try again, or message us on WhatsApp.",
    };
  }
}
