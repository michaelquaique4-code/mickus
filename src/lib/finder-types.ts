export type FinderPick = {
  variantId: string;
  deviceName: string;
  seriesSlug: string;
  deviceSlug: string;
  condition: string;
  storage: string | null;
  priceGhs: number;
  imageUrl: string | null;
  reason: string;
  /** False when we list it but don't have one on the shelf today. */
  inStock: boolean;
};

export type FinderResult = {
  picks: FinderPick[];
  summary: string;
  error: string | null;
  /** "ai" when the smart matcher chose, "basic" when the plain rules did. */
  source: "ai" | "basic";
  /** A short line explaining a "basic" result. */
  note: string | null;
  /** What the finder understood from the request, e.g. "Under GH₵8,000", "UK used". */
  understood: string[];
};
