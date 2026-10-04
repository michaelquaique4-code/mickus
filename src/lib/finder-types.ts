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
};

export type FinderResult = { picks: FinderPick[]; summary: string; error: string | null };
