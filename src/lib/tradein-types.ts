// Client-safe types shared by the estimator UI and the server functions.
// Nothing in this file describes internal pricing logic.

export type DeviceModelPublic = {
  id: string;
  brand: string;
  family: string;
  model_name: string;
  release_date: string;
  storage_options: number[];
  colors: string[];
};

export type ConditionOptionPublic = {
  id: string;
  code: string;
  label: string;
  helper: string | null;
  category: string;
  group_key: string;
};

export type EstimatorCatalog = {
  devices: DeviceModelPublic[];
  conditions: ConditionOptionPublic[];
};

export type BatteryReplacedAnswer = "yes" | "no" | "unsure";
export type PayoutMode = "store_credit" | "cash" | "upgrade";

export type TradeInDeviceInput = {
  deviceModelId: string;
  storageGb: number;
  color: string;
  conditionCodes: string[];
  batteryHealthPct: number | null;
  batteryReplaced: BatteryReplacedAnswer;
};

export type EstimateInput = {
  devices: TradeInDeviceInput[];
  targetDeviceId: string | null;
  payoutMode: PayoutMode;
};

/** Everything below is what the browser is allowed to receive. */
export type CustomerDeviceEstimate = {
  label: string;
  lowGhs: number;
  highGhs: number;
  lowUsd: number;
  highUsd: number;
};

export type CustomerEstimate = {
  devices: CustomerDeviceEstimate[];
  combinedGhs: number;
  combinedUsd: number;
  targetLabel: string | null;
  targetPriceGhs: number | null;
  targetPriceUsd: number | null;
  /** Positive = customer pays this much. Negative = M.tech pays the customer. */
  deltaGhs: number | null;
  deltaUsd: number | null;
  payoutMode: PayoutMode;
};

export type SubmittedQuote = {
  quoteNumber: string;
  expiresAt: string;
  publishedGhs: number;
  publishedUsd: number;
};
