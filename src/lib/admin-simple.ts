// The rules behind the owner's "Simple" view. Pure functions only, so they are tested on their own and the
// Simple and Pro views always agree: both read the same orders, quotes and stock.

export type SimpleOrder = {
  id: string;
  orderNumber: string;
  customerName: string;
  phone: string;
  email: string;
  address: string;
  city: string | null;
  notes: string | null;
  status: string;
  paymentStatus: string;
  totalGhs: number;
  createdAt: string;
  items: { name: string; options: string | null; quantity: number; price: number }[];
};

export type SimpleQuote = {
  id: string;
  quote_number: string;
  customer_name: string | null;
  customer_phone: string | null;
  status: string;
  payout_mode: string;
  published_customer_price_ghs: number | null;
  target_new_device_label: string | null;
  created_at: string;
  expires_at: string | null;
  breakdown?: unknown;
};

export type SimpleTab = "home" | "orders" | "stock" | "tradeins" | "people";

export const money = (n: number) => `GH₵${Math.round(n).toLocaleString("en-GH")}`;

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function isSameDay(iso: string, now: Date) {
  const d = new Date(iso);
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

/** An order that has been paid and is waiting for someone to pack and send it. */
export const needsPacking = (o: Pick<SimpleOrder, "status" | "paymentStatus">) =>
  o.paymentStatus === "paid" && o.status === "processing";

/** A trade-in quote a customer has booked and nobody has answered yet. */
export function quoteNeedsAnswer(q: Pick<SimpleQuote, "status" | "expires_at">, now = new Date()) {
  if (q.status !== "submitted") return false;
  return !q.expires_at || new Date(q.expires_at).getTime() > now.getTime();
}

export type Today = {
  newOrders: number;
  paidToday: number;
  revenueToday: number;
  toPack: number;
  onTheWay: number;
  quotesWaiting: number;
  lowStock: number;
};

export type NextStep = { label: string; tab: SimpleTab | null };

export function summariseToday(input: {
  orders: SimpleOrder[];
  quotes: SimpleQuote[];
  lowStockCount: number;
  now?: Date;
}): Today & { sentence: string; next: NextStep } {
  const now = input.now ?? new Date();
  const today = input.orders.filter((o) => isSameDay(o.createdAt, now));
  const paid = today.filter((o) => o.paymentStatus === "paid");
  const t: Today = {
    newOrders: today.length,
    paidToday: paid.length,
    revenueToday: paid.reduce((sum, o) => sum + o.totalGhs, 0),
    toPack: input.orders.filter(needsPacking).length,
    onTheWay: input.orders.filter((o) => o.status === "shipped").length,
    quotesWaiting: input.quotes.filter((q) => quoteNeedsAnswer(q, now)).length,
    lowStock: input.lowStockCount,
  };

  const parts: string[] = [];
  if (t.newOrders === 0) parts.push("No new orders yet today.");
  else if (t.paidToday > 0)
    parts.push(
      `You got ${plural(t.newOrders, "order")} today and ${money(t.revenueToday)} has been paid.`,
    );
  else parts.push(`You got ${plural(t.newOrders, "order")} today. None are paid yet.`);

  const attention: string[] = [];
  if (t.toPack) attention.push(`${plural(t.toPack, "paid order")} to pack`);
  if (t.quotesWaiting) attention.push(`${plural(t.quotesWaiting, "trade-in quote")} to answer`);
  if (t.lowStock) attention.push(`${plural(t.lowStock, "item")} running low`);
  parts.push(
    attention.length ? `Needs you: ${attention.join(", ")}.` : "Nothing is waiting on you.",
  );

  return { ...t, sentence: parts.join(" "), next: nextStep(t) };
}

/** One thing to do next, never a menu of twenty. */
export function nextStep(t: Pick<Today, "toPack" | "quotesWaiting" | "lowStock">): NextStep {
  if (t.toPack > 0) return { label: `Pack ${plural(t.toPack, "paid order")}`, tab: "orders" };
  if (t.quotesWaiting > 0)
    return { label: `Answer ${plural(t.quotesWaiting, "trade-in quote")}`, tab: "tradeins" };
  if (t.lowStock > 0) return { label: `Restock ${plural(t.lowStock, "item")}`, tab: "stock" };
  return { label: "You're all caught up", tab: null };
}

/** The words an owner uses for an order, not the system's. */
export function orderWords(status: string, paymentStatus: string) {
  if (status === "cancelled") return { text: "Cancelled", tone: "muted" as const };
  if (paymentStatus !== "paid" && status === "pending")
    return { text: "Waiting for payment", tone: "muted" as const };
  switch (status) {
    case "processing":
      return { text: "Paid, ready to pack", tone: "action" as const };
    case "shipped":
      return { text: "On the way", tone: "progress" as const };
    case "delivered":
      return { text: "Delivered", tone: "done" as const };
    default:
      return { text: "Order placed", tone: "muted" as const };
  }
}

/** The single button on an order: the next real step, or nothing when there is none. */
export function orderNextAction(status: string, paymentStatus: string) {
  if (paymentStatus !== "paid") return null;
  if (status === "processing") return { to: "shipped" as const, label: "Mark as sent" };
  if (status === "shipped") return { to: "delivered" as const, label: "Mark as delivered" };
  return null;
}

export function quoteWords(status: string) {
  switch (status) {
    case "submitted":
      return "Waiting for your answer";
    case "verified":
      return "Checked in person";
    case "accepted":
      return "Accepted";
    case "declined":
      return "Declined";
    case "expired":
      return "Expired";
    default:
      return "Draft";
  }
}

/** First device named in a quote's breakdown, e.g. "Apple iPhone 15 Pro 256GB". */
export function quoteDeviceLabel(q: Pick<SimpleQuote, "breakdown" | "target_new_device_label">) {
  const b = q.breakdown as { devices?: { label?: string }[] } | null | undefined;
  const labels = (b?.devices ?? []).map((d) => d.label).filter(Boolean) as string[];
  if (labels.length > 1) return `${labels[0]} and ${labels.length - 1} more`;
  return labels[0] ?? "Phone trade-in";
}

/** "024 400 0000", "+233 24 400 0000" and "0244000000" all become a working wa.me number. */
export function whatsappDigits(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const digits = phone.replace(/[^\d]/g, "");
  if (digits.length < 9) return null;
  if (digits.startsWith("233")) return digits;
  if (digits.startsWith("0")) return `233${digits.slice(1)}`;
  if (digits.length === 9) return `233${digits}`;
  return digits;
}

export function whatsappLink(phone: string | null | undefined, message: string) {
  const n = whatsappDigits(phone);
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(message)}` : null;
}

export type SetupItem = {
  id: string;
  label: string;
  hint: string;
  done: boolean;
  tab: SimpleTab | null;
};

/** A short list that ticks itself as the shop gets set up. */
export function setupChecklist(input: {
  hasStock: boolean;
  orderCount: number;
  quotesHandled: number;
}): SetupItem[] {
  return [
    {
      id: "stock",
      label: "Add stock to what you sell",
      hint: "Until a phone has stock, shoppers see “Ask if it's in stock”.",
      done: input.hasStock,
      tab: "stock",
    },
    {
      id: "order",
      label: "Receive your first order",
      hint: "Share the shop link on WhatsApp and TikTok.",
      done: input.orderCount > 0,
      tab: "orders",
    },
    {
      id: "tradein",
      label: "Answer your first trade-in",
      hint: "Accept or decline a quote in the Trade-ins tab.",
      done: input.quotesHandled > 0,
      tab: "tradeins",
    },
  ];
}
