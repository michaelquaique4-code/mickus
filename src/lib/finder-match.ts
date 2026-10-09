// Pure, dependency-free helpers for the product finder: read what the shopper typed and rank stock against it.
// Used on its own when the AI is unavailable, to narrow the catalogue before the AI sees it, and to check
// the AI's answer so it can never recommend something that breaks what the shopper asked for.

import { canonical } from "./search";

export type FinderRow = {
  variantId: string;
  deviceName: string;
  seriesName: string;
  seriesSlug: string;
  deviceSlug: string;
  condition: string; // "new" | "used"
  storage: string | null;
  storageGb: number | null;
  sim: string | null;
  colour: string | null;
  priceGhs: number;
  imageUrl: string | null;
  /** Release year, when known. */
  year: number | null;
  chip: string | null;
  /** False for items we list but don't have on the shelf today: shown last, as "ask us". */
  inStock: boolean;
};

export type Category = "phone" | "laptop" | "watch" | "tablet" | "earbuds" | "console";

export type ParsedNeed = {
  maxBudget: number | null;
  minBudget: number | null;
  condition: "new" | "used" | null;
  categories: Category[];
  /** "15", "16e": the model number the shopper named. */
  modelNumber: string | null;
  /** "pro", "max", "plus", "mini", "air", "ultra", "se" the shopper named. */
  variants: string[];
  /** "m2": a laptop or tablet chip the shopper named. */
  chip: string | null;
  storageGb: number | null;
  sim: "esim" | "physical" | null;
  /** Every other word they typed, used to spot a colour. */
  words: string[];
  wants: {
    camera: boolean;
    battery: boolean;
    cheap: boolean;
    compact: boolean;
    big: boolean;
    premium: boolean;
    gaming: boolean;
    student: boolean;
  };
};

const CATEGORY_WORDS: Record<Category, RegExp> = {
  phone: /\b(phones?|iphones?|smartphones?|mobile|handset)\b/i,
  laptop: /\b(laptops?|macbooks?|macs?|computers?|notebooks?)\b/i,
  watch: /\b(watch(?:es)?|smartwatch(?:es)?|wearables?)\b/i,
  tablet: /\b(ipads?|tablets?)\b/i,
  earbuds: /\b(airpods?|earbuds?|earphones?|headphones?|headset)\b/i,
  console: /\b(ps5|ps 5|playstation|consoles?)\b/i,
};

/** "6k" -> 6000, "6,500" -> 6500, "GHS 6 500" -> 6500. */
function toNumber(raw: string, suffix?: string): number {
  const n = parseFloat(raw.replace(/[,\s]/g, ""));
  return suffix && /^k$/i.test(suffix) ? n * 1000 : n;
}

const MONEY = String.raw`(?:ghs|gh₵|gh¢|₵|¢|cedis?)?\s*(\d[\d,\s]*(?:\.\d+)?)(?!\d|\s*(?:gb|tb|inch|mah|mp|hz)\b)\s*(k)?`;
// A figure is only a price when it is spelled like one: a currency word or sign, or "k", or at least 3 digits.
const looksLikePrice = (raw: string, suffix?: string) => !!suffix || toNumber(raw) >= 300;

const VARIANT_WORDS = ["pro", "max", "plus", "mini", "air", "ultra", "se"] as const;
const SERIES_WORDS = new Set([
  "iphone",
  "ipad",
  "watch",
  "series",
  "airpods",
  "gen",
  "macbook",
  "ultra",
  "se",
  "mini",
  "air",
  "pro",
  "max",
]);

/** "10th" -> "10", so "iPad 10" finds "iPad (10th generation)". */
const ordinal = (tok: string) => tok.replace(/^(\d+)(?:st|nd|rd|th)$/, "$1");

/** Fix the spellings people actually type: "iphne15pro", "macbok", "air pod", "ifone". */
export function fixSpelling(text: string): string {
  return text
    .toLowerCase()
    .replace(/\b(?:iph?o?ne?|ifone|iphon|iphne|aiphone|iphoen|ipohne)(?=\s|\d|$)/g, "iphone")
    .replace(/\b(?:mac ?bo?o?k|macbok|mackbook|macbookk)s?\b/g, "macbook")
    .replace(/\b(?:air ?pods?|airpds|airpod)\b/g, "airpods")
    .replace(/\b(?:ipda|idap|ipadd)\b/g, "ipad")
    .replace(/\b(iphone|ipad|airpods|macbook|series|watch|ultra|se)(\d)/g, "$1 $2")
    .replace(/\b(1\d)(pro|plus|max|mini)/g, "$1 $2")
    .replace(/\b(pro)(max)\b/g, "$1 $2");
}

export function parseNeed(text: string): ParsedNeed {
  const t = fixSpelling(text);
  let maxBudget: number | null = null;
  let minBudget: number | null = null;
  let used = ""; // the part of the sentence that was a price, so it isn't read again as a model

  const between = t.match(
    new RegExp(String.raw`between\s+${MONEY}\s+(?:and|to|-)\s+${MONEY}`, "i"),
  );
  const range = t.match(new RegExp(String.raw`${MONEY}\s*(?:-|to)\s*${MONEY}`, "i"));
  const under = t.match(
    new RegExp(
      String.raw`(?:under|below|less than|up to|upto|max(?:imum)?|within|not more than|no more than|(?:max(?:imum)?\s+)?budget(?: of| is)?|at most)\s*${MONEY}`,
      "i",
    ),
  );
  const over = t.match(
    new RegExp(String.raw`(?:over|above|more than|at least|min(?:imum)?|from)\s*${MONEY}`, "i"),
  );
  const around = t.match(
    new RegExp(String.raw`(?:around|about|roughly|approx(?:imately)?|~)\s*${MONEY}`, "i"),
  );

  const rangeOk =
    range &&
    looksLikePrice(range[1]!, range[2]) &&
    looksLikePrice(range[3]!, range[4]) &&
    toNumber(range[1]!, range[2]) < toNumber(range[3]!, range[4]);

  if (between) {
    const a = toNumber(between[1]!, between[2]);
    const b = toNumber(between[3]!, between[4]);
    minBudget = Math.min(a, b);
    maxBudget = Math.max(a, b);
    used = between[0];
  } else if (rangeOk) {
    minBudget = toNumber(range[1]!, range[2]);
    maxBudget = toNumber(range[3]!, range[4]);
    used = range[0];
  } else if (under && looksLikePrice(under[1]!, under[2])) {
    maxBudget = toNumber(under[1]!, under[2]);
    used = under[0];
  } else if (around && looksLikePrice(around[1]!, around[2])) {
    const n = toNumber(around[1]!, around[2]);
    minBudget = Math.round(n * 0.8);
    maxBudget = Math.round(n * 1.2);
    used = around[0];
  } else if (over && looksLikePrice(over[1]!, over[2])) {
    minBudget = toNumber(over[1]!, over[2]);
    used = over[0];
  } else {
    // A bare amount with a currency marker or a "k" ("GHS 6,000", "6k") is read as a ceiling.
    const bare = t.match(
      new RegExp(
        String.raw`(?:ghs|gh₵|gh¢|₵|¢)\s*(\d[\d,\s]*(?:\.\d+)?)\s*(k)?|\b(\d{1,3}(?:\.\d+)?)\s*k\b`,
        "i",
      ),
    );
    if (bare) {
      maxBudget = bare[1] ? toNumber(bare[1], bare[2]) : toNumber(bare[3]!, "k");
      used = bare[0];
    }
  }
  // Ignore nonsense such as a model number read as a price.
  if (maxBudget !== null && maxBudget < 300) maxBudget = null;
  if (minBudget !== null && minBudget < 300) minBudget = null;

  const rest = used ? t.replace(used, " ") : t;

  const eitherCondition =
    /\b(new (?:or|and|\/) ?(?:uk )?used|(?:uk )?used (?:or|and|\/) ?new|either)\b/i.test(rest);
  const wantsNew = /\b(brand ?new|sealed|new)\b/i.test(rest);
  const wantsUsed = /\b(uk[- ]?used|used|second ?hand|refurb(?:ished)?|pre[- ]?owned)\b/i.test(
    rest,
  );
  const condition = eitherCondition
    ? null
    : wantsNew && !wantsUsed
      ? "new"
      : wantsUsed && !wantsNew
        ? "used"
        : null;

  const categories = (Object.keys(CATEGORY_WORDS) as Category[]).filter((c) =>
    CATEGORY_WORDS[c].test(rest),
  );

  // Storage: "256gb", "256 GB", "1tb".
  let storageGb: number | null = null;
  const gb = rest.match(/\b(\d{2,4})\s*gb\b/);
  const tb = rest.match(/\b(\d)\s*tb\b/);
  if (gb) storageGb = Number(gb[1]);
  else if (tb) storageGb = Number(tb[1]) * 1024;

  const sim = /\be-?sim\b/i.test(rest)
    ? "esim"
    : /\b(physical|dual|nano)[- ]?sim\b|\bsim card\b/i.test(rest)
      ? "physical"
      : null;

  // Model words, read from the same canonical spelling the shop search uses ("promax" -> "pro max").
  const tokens = canonical(rest).split(" ").filter(Boolean);
  let modelNumber: string | null = null;
  let chip: string | null = null;
  tokens.forEach((tok, i) => {
    const prev = tokens[i - 1] ?? "";
    const m = tok.match(/^(\d{1,2})(e?)$/);
    if (m && !modelNumber) {
      const n = Number(m[1]);
      if ((n >= 11 && n <= 19) || SERIES_WORDS.has(prev)) modelNumber = tok;
    }
    if (/^m[1-9]$/.test(tok) && !chip) chip = tok;
  });
  const hasContext =
    modelNumber !== null || chip !== null || categories.some((c) => c !== "console");
  const variants = hasContext ? VARIANT_WORDS.filter((v) => tokens.includes(v)) : [];

  const words = tokens.filter(
    (w) => !/^\d+(gb|tb)?$/.test(w) && w.length > 2 && !(variants as string[]).includes(w),
  );

  return {
    maxBudget,
    minBudget,
    condition,
    categories,
    modelNumber,
    variants,
    chip,
    storageGb,
    sim,
    words,
    wants: {
      camera: /\b(camera|photos?|photography|video|vlog|content|tiktok|instagram|selfie)\b/i.test(
        rest,
      ),
      battery: /\b(battery|long[- ]lasting|all day)\b/i.test(rest),
      cheap: /\b(cheap(?:est)?|budget|affordable|low cost|save)\b/i.test(rest),
      compact: /\b(small|compact|one[- ]hand|pocket|light(?:weight)?)\b/i.test(rest),
      big: /\b(big(?:ger)? screen|large|biggest)\b/i.test(rest),
      premium: /\b(best|flagship|top|latest|newest|premium|pro)\b/i.test(rest),
      gaming: /\b(gam(?:e|es|ing|er)|fortnite|pubg|cod)\b/i.test(rest),
      student: /\b(student|school|university|uni|study|class|assignments?)\b/i.test(rest),
    },
  };
}

/** True when the shopper named a specific model rather than just a kind of product. */
export const namesAModel = (need: ParsedNeed) =>
  need.modelNumber !== null || need.chip !== null || need.variants.length > 0;

export function categoryOf(
  row: Pick<FinderRow, "seriesName" | "seriesSlug" | "deviceName">,
): Category | null {
  const s = `${row.seriesSlug} ${row.seriesName} ${row.deviceName}`.toLowerCase();
  if (/airpods/.test(s)) return "earbuds";
  if (/apple watch|watch/.test(s)) return "watch";
  if (/macbook/.test(s)) return "laptop";
  if (/ipad/.test(s)) return "tablet";
  if (/playstation|ps5/.test(s)) return "console";
  if (/iphone/.test(s)) return "phone";
  return null;
}

/**
 * Does this item match the model the shopper named?
 * "exact": same model. "extra": the model plus more ("15 Pro" when they asked for "15").
 * "no": a different model. "n/a": they didn't name one.
 */
export function modelFit(
  row: Pick<FinderRow, "deviceName">,
  need: ParsedNeed,
): "exact" | "extra" | "no" | "n/a" {
  if (!namesAModel(need)) return "n/a";
  const tok = new Set(canonical(row.deviceName).split(" ").map(ordinal));
  if (need.modelNumber && !tok.has(need.modelNumber)) return "no";
  if (need.chip && !tok.has(need.chip)) return "no";
  const bare = new Set(
    canonical(row.deviceName.replace(/\([^)]*\)/g, " "))
      .split(" ")
      .map(ordinal),
  );
  const has = VARIANT_WORDS.filter((v) => bare.has(v));
  if (need.variants.some((v) => !has.includes(v as (typeof VARIANT_WORDS)[number]))) return "no";
  return has.some((v) => !need.variants.includes(v)) ? "extra" : "exact";
}

type Relax = { budget?: boolean; model?: boolean };

/** Rows that satisfy the hard constraints (category, condition, budget, model). */
export function filterByNeed(rows: FinderRow[], need: ParsedNeed, relax: Relax = {}): FinderRow[] {
  return rows.filter((r) => {
    if (need.condition && r.condition !== need.condition) return false;
    if (need.categories.length) {
      const c = categoryOf(r);
      if (!c || !need.categories.includes(c)) return false;
    }
    if (!relax.budget) {
      if (need.maxBudget !== null && r.priceGhs > need.maxBudget) return false;
      if (need.minBudget !== null && r.priceGhs < need.minBudget) return false;
    }
    if (!relax.model && modelFit(r, need) === "no") return false;
    return true;
  });
}

const cedi = (n: number) => `GH₵${Math.round(n).toLocaleString("en-GH")}`;

/** Higher is a better match. Only called on rows that already satisfy the hard constraints. */
export function scoreRow(row: FinderRow, need: ParsedNeed): number {
  let score = 0;
  const name = row.deviceName.toLowerCase();
  const isPro = /\bpro\b/.test(name);
  const isMax = /\b(max|plus|ultra)\b/.test(name);
  const isMini = /\b(mini|se|e)\b/.test(name) && !isPro;

  if (row.inStock) score += 100; // something on the shelf beats something we would have to source

  // Use the budget well: closer to the ceiling means more phone for the money.
  if (need.maxBudget) score += 40 * Math.min(1, row.priceGhs / need.maxBudget);
  else score += 10;

  const fit = modelFit(row, need);
  if (fit === "exact") score += 150;
  else if (fit === "extra") score += 15;
  if (need.storageGb && row.storageGb === need.storageGb) score += 120;
  if (need.sim && row.sim === need.sim) score += 15;
  if (row.colour && need.words.length) {
    const colourWords = canonical(row.colour).split(" ");
    if (colourWords.some((w) => w.length > 2 && need.words.includes(w))) score += 30;
  }

  if (row.year) score += Math.max(0, (row.year - 2018) * 2.5);
  if (need.wants.camera && (isPro || /\bmax\b/.test(name))) score += 25;
  if (need.wants.battery && isMax) score += 20;
  if (need.wants.big && isMax) score += 15;
  if (need.wants.compact && (isMini || /\bair\b/.test(name))) score += 20;
  if (need.wants.premium && isPro) score += 15;
  if (need.wants.gaming && (isPro || row.chip?.startsWith("A1") === true)) score += 10;
  if (need.wants.student && /macbook air/.test(name)) score += 25;
  if (need.wants.cheap)
    score += 30 * (1 - Math.min(1, row.priceGhs / (need.maxBudget ?? row.priceGhs * 2)));
  return score;
}

export function reasonFor(
  row: Pick<FinderRow, "condition" | "priceGhs" | "deviceName" | "chip"> & { inStock?: boolean },
  need: ParsedNeed,
): string {
  const parts: string[] = [];
  const inStock = row.inStock !== false;
  if (need.maxBudget && row.priceGhs <= need.maxBudget)
    parts.push(`Fits your ${cedi(need.maxBudget)} budget at ${cedi(row.priceGhs)}`);
  else if (need.maxBudget)
    parts.push(`${cedi(row.priceGhs)}, above your ${cedi(need.maxBudget)} budget but the closest`);
  else parts.push(inStock ? `${cedi(row.priceGhs)} in stock now` : `${cedi(row.priceGhs)}`);
  parts.push(
    row.condition === "used"
      ? "UK used, graded by hand across 42 checkpoints"
      : "brand new and sealed",
  );
  if (need.wants.camera && /\b(pro|max)\b/i.test(row.deviceName))
    parts.push("Pro-grade cameras for photos and video");
  if (need.wants.battery && /\b(max|plus)\b/i.test(row.deviceName))
    parts.push("a bigger battery for long days");
  if (need.wants.compact && /\b(mini|se|air)\b/i.test(row.deviceName))
    parts.push("easy to carry and use one-handed");
  if (!inStock) parts.push("not on the shelf today, ask us and we'll confirm");
  return parts.join(" · ") + ".";
}

/** Top `limit` picks, best first, one per model (or per storage when a model was named). */
export function rankBasic(rows: FinderRow[], need: ParsedNeed, limit = 3, relax: Relax = {}) {
  const named = namesAModel(need);
  const best = new Map<string, { row: FinderRow; score: number }>();
  for (const row of filterByNeed(rows, need, relax)) {
    const score = scoreRow(row, need);
    const key = `${row.seriesSlug}/${row.deviceSlug}/${row.condition}${
      named ? `/${row.storageGb ?? ""}` : ""
    }`;
    const cur = best.get(key);
    if (!cur || score > cur.score) best.set(key, { row, score });
  }
  return [...best.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ row }) => ({ row, reason: reasonFor(row, need) }));
}

export type Ranked = {
  picks: ReturnType<typeof rankBasic>;
  /** What had to be loosened to find anything. */
  relaxed: "budget" | "model" | null;
};

/** Strict match first; if nothing fits, loosen the budget, then the model, and say which. */
export function rankWithFallback(rows: FinderRow[], need: ParsedNeed, limit = 3): Ranked {
  const strict = rankBasic(rows, need, limit);
  if (strict.length) return { picks: strict, relaxed: null };
  const hasBudget = need.maxBudget !== null || need.minBudget !== null;
  if (hasBudget) {
    const b = rankBasic(rows, need, limit, { budget: true });
    if (b.length) return { picks: b, relaxed: "budget" };
  }
  if (namesAModel(need)) {
    const m = rankBasic(rows, need, limit, { model: true });
    if (m.length) return { picks: m, relaxed: "model" };
    const both = rankBasic(rows, need, limit, { model: true, budget: true });
    if (both.length) return { picks: both, relaxed: "model" };
  }
  return { picks: [], relaxed: null };
}

/** Narrow a big catalogue for the AI: hard constraints first, then best scores, capped to keep prompts small. */
export function shortlistForAi(rows: FinderRow[], need: ParsedNeed, cap = 60): FinderRow[] {
  // Prefer rows that meet everything asked; loosen the budget, then the model, only when nothing does.
  const pool =
    [
      filterByNeed(rows, need),
      filterByNeed(rows, need, { budget: true }),
      filterByNeed(rows, need, { budget: true, model: true }),
    ].find((p) => p.length > 0) ?? rows;
  return [...pool].sort((x, y) => scoreRow(y, need) - scoreRow(x, need)).slice(0, cap);
}

const NICE: Record<string, string> = {
  iphone: "iPhone",
  ipad: "iPad",
  macbook: "MacBook",
  airpods: "AirPods",
  ps5: "PS5",
};

/** Short plain-English chips showing what we understood, so shoppers can see the search "heard" them. */
export function describeNeed(need: ParsedNeed): string[] {
  const out: string[] = [];
  const cats: Record<Category, string> = {
    phone: "Phone",
    laptop: "Laptop",
    watch: "Watch",
    tablet: "Tablet",
    earbuds: "Earbuds",
    console: "Console",
  };
  const upper = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);
  if (namesAModel(need)) {
    // "iPhone 15 Pro", "AirPods Pro 2", "MacBook Air M2": the name the way people say it.
    const noun: Record<Category, string> = {
      phone: "iPhone",
      tablet: "iPad",
      laptop: "MacBook",
      earbuds: "AirPods",
      watch: "Apple Watch",
      console: "PS5",
    };
    const first = need.categories[0];
    const variants = need.variants.map(upper);
    const chip = need.chip?.toUpperCase();
    const bits =
      first === "phone" || !first
        ? [first ? noun[first] : null, need.modelNumber, ...variants]
        : [noun[first], ...variants, chip, need.modelNumber];
    out.push(bits.filter(Boolean).join(" "));
  } else if (need.categories.length) {
    out.push(need.categories.map((c) => cats[c]).join(" or "));
  }
  if (need.storageGb)
    out.push(need.storageGb >= 1024 ? `${need.storageGb / 1024}TB` : `${need.storageGb}GB`);
  if (need.sim) out.push(need.sim === "esim" ? "eSIM" : "Physical SIM");
  if (need.minBudget !== null && need.maxBudget !== null)
    out.push(`${cedi(need.minBudget)} to ${cedi(need.maxBudget)}`);
  else if (need.maxBudget !== null) out.push(`Under ${cedi(need.maxBudget)}`);
  else if (need.minBudget !== null) out.push(`Over ${cedi(need.minBudget)}`);
  if (need.condition) out.push(need.condition === "used" ? "UK used" : "Brand new");
  return out;
}
