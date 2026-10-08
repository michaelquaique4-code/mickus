// Pure, dependency-free helpers for the product finder: read what the shopper typed and rank stock against it.
// Used on its own when the AI is unavailable, and to narrow the catalogue before the AI sees it.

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
};

export type Category = "phone" | "laptop" | "watch" | "tablet" | "earbuds" | "console";

export type ParsedNeed = {
  maxBudget: number | null;
  minBudget: number | null;
  condition: "new" | "used" | null;
  categories: Category[];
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
  laptop: /\b(laptops?|macbooks?|computers?|notebooks?)\b/i,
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

const MONEY = String.raw`(?:ghs|gh₵|gh¢|₵|¢|cedis?)?\s*(\d[\d,\s]*(?:\.\d+)?)\s*(k)?`;

export function parseNeed(text: string): ParsedNeed {
  const t = text.toLowerCase();
  let maxBudget: number | null = null;
  let minBudget: number | null = null;

  const between = t.match(
    new RegExp(String.raw`between\s+${MONEY}\s+(?:and|to|-)\s+${MONEY}`, "i"),
  );
  const range = t.match(new RegExp(String.raw`${MONEY}\s*(?:-|to)\s*${MONEY}`, "i"));
  const under = t.match(
    new RegExp(
      String.raw`(?:under|below|less than|up to|upto|max(?:imum)?|within|not more than|no more than|budget(?: of| is)?|at most)\s*${MONEY}`,
      "i",
    ),
  );
  const over = t.match(
    new RegExp(String.raw`(?:over|above|more than|at least|min(?:imum)?|from)\s*${MONEY}`, "i"),
  );
  const around = t.match(
    new RegExp(String.raw`(?:around|about|roughly|approx(?:imately)?|~)\s*${MONEY}`, "i"),
  );

  if (between) {
    const a = toNumber(between[1]!, between[2]);
    const b = toNumber(between[3]!, between[4]);
    minBudget = Math.min(a, b);
    maxBudget = Math.max(a, b);
  } else if (range && toNumber(range[1]!, range[2]) < toNumber(range[3]!, range[4])) {
    minBudget = toNumber(range[1]!, range[2]);
    maxBudget = toNumber(range[3]!, range[4]);
  } else if (under) {
    maxBudget = toNumber(under[1]!, under[2]);
  } else if (around) {
    const n = toNumber(around[1]!, around[2]);
    minBudget = Math.round(n * 0.8);
    maxBudget = Math.round(n * 1.2);
  } else if (over) {
    minBudget = toNumber(over[1]!, over[2]);
  } else {
    // A bare amount with a currency marker or a "k" ("GHS 6,000", "6k") is read as a ceiling.
    const bare = t.match(
      new RegExp(
        String.raw`(?:ghs|gh₵|gh¢|₵|¢)\s*(\d[\d,\s]*(?:\.\d+)?)\s*(k)?|\b(\d{1,3}(?:\.\d+)?)\s*k\b`,
        "i",
      ),
    );
    if (bare) maxBudget = bare[1] ? toNumber(bare[1], bare[2]) : toNumber(bare[3]!, "k");
  }
  // Ignore nonsense such as a model number read as a price.
  if (maxBudget !== null && maxBudget < 300) maxBudget = null;
  if (minBudget !== null && minBudget < 300) minBudget = null;

  const eitherCondition =
    /\b(new (?:or|and|\/) ?(?:uk )?used|(?:uk )?used (?:or|and|\/) ?new|either)\b/i.test(t);
  const wantsNew = /\b(brand ?new|sealed|new)\b/i.test(t);
  const wantsUsed = /\b(uk[- ]?used|used|second ?hand|refurb(?:ished)?|pre[- ]?owned)\b/i.test(t);
  const condition = eitherCondition
    ? null
    : wantsNew && !wantsUsed
      ? "new"
      : wantsUsed && !wantsNew
        ? "used"
        : null;

  const categories = (Object.keys(CATEGORY_WORDS) as Category[]).filter((c) =>
    CATEGORY_WORDS[c].test(t),
  );

  return {
    maxBudget,
    minBudget,
    condition,
    categories,
    wants: {
      camera: /\b(camera|photos?|photography|video|vlog|content|tiktok|instagram|selfie)\b/i.test(
        t,
      ),
      battery: /\b(battery|long[- ]lasting|all day)\b/i.test(t),
      cheap: /\b(cheap(?:est)?|budget|affordable|low cost|save)\b/i.test(t),
      compact: /\b(small|compact|one[- ]hand|pocket|mini|light(?:weight)?)\b/i.test(t),
      big: /\b(big(?:ger)? screen|large|plus|max)\b/i.test(t),
      premium: /\b(best|flagship|top|latest|newest|premium|pro)\b/i.test(t),
      gaming: /\b(gam(?:e|es|ing|er)|fortnite|pubg|cod)\b/i.test(t),
      student: /\b(student|school|university|uni|study|class|assignments?)\b/i.test(t),
    },
  };
}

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

/** Rows that satisfy the hard constraints (category, condition, budget). */
export function filterByNeed(rows: FinderRow[], need: ParsedNeed): FinderRow[] {
  return rows.filter((r) => {
    if (need.condition && r.condition !== need.condition) return false;
    if (need.categories.length) {
      const c = categoryOf(r);
      if (!c || !need.categories.includes(c)) return false;
    }
    if (need.maxBudget !== null && r.priceGhs > need.maxBudget) return false;
    if (need.minBudget !== null && r.priceGhs < need.minBudget) return false;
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

  // Use the budget well: closer to the ceiling means more phone for the money.
  if (need.maxBudget) score += 40 * Math.min(1, row.priceGhs / need.maxBudget);
  else score += 10;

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
  row: Pick<FinderRow, "condition" | "priceGhs" | "deviceName" | "chip">,
  need: ParsedNeed,
): string {
  const parts: string[] = [];
  if (need.maxBudget)
    parts.push(`Fits your ${cedi(need.maxBudget)} budget at ${cedi(row.priceGhs)}`);
  else parts.push(`${cedi(row.priceGhs)} in stock now`);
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
  return parts.join(" · ") + ".";
}

/** Top `limit` picks, best first, with at most one pick per model so the shopper sees real choice. */
export function rankBasic(rows: FinderRow[], need: ParsedNeed, limit = 3) {
  const best = new Map<string, { row: FinderRow; score: number }>();
  for (const row of filterByNeed(rows, need)) {
    const score = scoreRow(row, need);
    const key = `${row.seriesSlug}/${row.deviceSlug}/${row.condition}`;
    const cur = best.get(key);
    if (!cur || score > cur.score) best.set(key, { row, score });
  }
  return [...best.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ row }) => ({ row, reason: reasonFor(row, need) }));
}

/** Narrow a big catalogue for the AI: hard constraints first, then best scores, capped to keep prompts small. */
export function shortlistForAi(rows: FinderRow[], need: ParsedNeed, cap = 60): FinderRow[] {
  const filtered = filterByNeed(rows, need);
  const pool = filtered.length >= 3 ? filtered : rows;
  return [...pool].sort((a, b) => scoreRow(b, need) - scoreRow(a, need)).slice(0, cap);
}
