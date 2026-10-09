// Forgiving search shared by the shop and Help: copes with spacing ("promax"), typos ("iphne") and
// plurals, but never confuses model numbers ("15" must not find "150" or "16").

export function normalise(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/(\d)\s*(gb|tb)\b/g, "$1$2") // "256 gb" -> "256gb"
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const REWRITES: [RegExp, string][] = [
  [/\bpro ?max\b/g, "pro max"],
  [/\bi ?phones?\b/g, "iphone"],
  [/\bphones?\b/g, "iphone"],
  [/\bmac ?books?\b/g, "macbook"],
  [/\blaptops?\b/g, "macbook"],
  [/\bair ?pods?\b/g, "airpods"],
  [/\bearbuds?\b/g, "airpods"],
  [/\bplay ?station( ?5)?\b/g, "ps5"],
  [/\bwatch(es)?\b/g, "watch"],
  [/\bi ?pads?\b/g, "ipad"],
  [/\btablets?\b/g, "ipad"],
];

/** Lower-case, strip accents and punctuation, and fold common spellings to one form. */
export function canonical(input: string): string {
  let s = normalise(input);
  for (const [re, to] of REWRITES) s = s.replace(re, to);
  return s.replace(/\s+/g, " ").trim();
}

function editDistance(a: string, b: string, limit: number): number {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(
        prev[j]! + 1,
        cur[j - 1]! + 1,
        prev[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      best = Math.min(best, cur[j]!);
    }
    if (best > limit) return limit + 1;
    prev = cur;
  }
  return prev[b.length]!;
}

const hasDigit = (t: string) => /\d/.test(t);

/** How well one query word matches one word of the text: 3 exact, 2 prefix, 1 close typo, 0 none. */
function tokenScore(q: string, t: string): number {
  if (q === t) return 3;
  // Model numbers and sizes must match exactly, otherwise "15" would find "150" and "16" would find "16e".
  if (hasDigit(q) || hasDigit(t)) return 0;
  if (q.length >= 2 && t.startsWith(q)) return 2;
  if (q.length >= 4) {
    const limit = q.length >= 8 ? 2 : 1;
    if (editDistance(q, t, limit) <= limit) return 1;
  }
  return 0;
}

/** 0 when any word of the query finds nothing; otherwise a higher number means a better match. */
export function searchScore(query: string, text: string): number {
  const q = canonical(query).split(" ").filter(Boolean);
  if (!q.length) return 0;
  const words = canonical(text).split(" ").filter(Boolean);
  let total = 0;
  for (const qt of q) {
    let best = 0;
    for (const w of words) best = Math.max(best, tokenScore(qt, w));
    if (best === 0) return 0;
    total += best;
  }
  return total;
}

/** Items that match, best first; with an empty query, everything in its original order. */
export function searchItems<T>(items: T[], query: string, textOf: (item: T) => string): T[] {
  if (!query.trim()) return items;
  return items
    .map((item, i) => ({ item, i, score: searchScore(query, textOf(item)) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .map((r) => r.item);
}
