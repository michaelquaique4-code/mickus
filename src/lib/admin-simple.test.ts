import { describe, expect, it } from "vitest";
import {
  nextStep,
  orderNextAction,
  orderWords,
  quoteDeviceLabel,
  quoteNeedsAnswer,
  setupChecklist,
  summariseToday,
  whatsappDigits,
  whatsappLink,
  type SimpleOrder,
  type SimpleQuote,
} from "./admin-simple";

const NOW = new Date("2026-10-09T14:00:00");

const order = (over: Partial<SimpleOrder> = {}): SimpleOrder => ({
  id: "o",
  orderNumber: "MT-1",
  customerName: "Ama",
  phone: "0244000000",
  email: "a@b.co",
  address: "12 Oak St",
  city: null,
  notes: null,
  status: "processing",
  paymentStatus: "paid",
  totalGhs: 5060,
  createdAt: "2026-10-09T09:00:00",
  items: [],
  ...over,
});
const quote = (over: Partial<SimpleQuote> = {}): SimpleQuote => ({
  id: "q",
  quote_number: "Q-1",
  customer_name: "Kofi",
  customer_phone: "0200000000",
  status: "submitted",
  payout_mode: "cash",
  published_customer_price_ghs: 3000,
  target_new_device_label: null,
  created_at: "2026-10-08T09:00:00",
  expires_at: "2026-10-15T09:00:00",
  ...over,
});

describe("today's sentence", () => {
  it("says so plainly when nothing has happened", () => {
    const t = summariseToday({ orders: [], quotes: [], lowStockCount: 0, now: NOW });
    expect(t.sentence).toBe("No new orders yet today. Nothing is waiting on you.");
    expect(t.next).toEqual({ label: "You're all caught up", tab: null });
  });

  it("counts only today's orders, and only paid ones as money", () => {
    const t = summariseToday({
      orders: [
        order({ id: "1", totalGhs: 1000 }),
        order({ id: "2", totalGhs: 2000, paymentStatus: "pending", status: "pending" }),
        order({ id: "3", totalGhs: 9999, createdAt: "2026-10-01T09:00:00" }),
      ],
      quotes: [],
      lowStockCount: 0,
      now: NOW,
    });
    expect(t.newOrders).toBe(2);
    expect(t.revenueToday).toBe(1000);
    expect(t.sentence).toContain("You got 2 orders today and GH₵1,000 has been paid.");
  });

  it("uses singular and plural correctly", () => {
    const one = summariseToday({
      orders: [order()],
      quotes: [quote()],
      lowStockCount: 1,
      now: NOW,
    });
    expect(one.sentence).toContain(
      "1 paid order to pack, 1 trade-in quote to answer, 1 item running low",
    );
    const many = summariseToday({
      orders: [order({ id: "a" }), order({ id: "b" })],
      quotes: [],
      lowStockCount: 3,
      now: NOW,
    });
    expect(many.sentence).toContain("2 paid orders to pack");
    expect(many.sentence).toContain("3 items running low");
  });

  it("does not ask the owner to answer an expired quote", () => {
    expect(quoteNeedsAnswer(quote({ expires_at: "2026-10-01T00:00:00" }), NOW)).toBe(false);
    expect(quoteNeedsAnswer(quote({ status: "accepted" }), NOW)).toBe(false);
    expect(quoteNeedsAnswer(quote(), NOW)).toBe(true);
  });
});

describe("one next step", () => {
  it("puts paid orders first, then quotes, then stock", () => {
    expect(nextStep({ toPack: 2, quotesWaiting: 5, lowStock: 9 })).toEqual({
      label: "Pack 2 paid orders",
      tab: "orders",
    });
    expect(nextStep({ toPack: 0, quotesWaiting: 1, lowStock: 9 }).tab).toBe("tradeins");
    expect(nextStep({ toPack: 0, quotesWaiting: 0, lowStock: 1 })).toEqual({
      label: "Restock 1 item",
      tab: "stock",
    });
  });
});

describe("order wording and buttons", () => {
  it("uses everyday words", () => {
    expect(orderWords("processing", "paid").text).toBe("Paid, ready to pack");
    expect(orderWords("shipped", "paid").text).toBe("On the way");
    expect(orderWords("pending", "pending").text).toBe("Waiting for payment");
    expect(orderWords("cancelled", "paid").text).toBe("Cancelled");
  });

  it("offers only the next real step, and never for an unpaid order", () => {
    expect(orderNextAction("processing", "paid")).toEqual({ to: "shipped", label: "Mark as sent" });
    expect(orderNextAction("shipped", "paid")).toEqual({
      to: "delivered",
      label: "Mark as delivered",
    });
    expect(orderNextAction("delivered", "paid")).toBeNull();
    expect(orderNextAction("processing", "pending")).toBeNull();
    expect(orderNextAction("cancelled", "paid")).toBeNull();
  });
});

describe("phone numbers and WhatsApp", () => {
  it("turns every way of writing a Ghana number into one that works", () => {
    for (const raw of [
      "0244000000",
      "024 400 0000",
      "+233 24 400 0000",
      "233244000000",
      "244000000",
    ]) {
      expect(whatsappDigits(raw)).toBe("233244000000");
    }
  });

  it("returns nothing for a number that can't work", () => {
    expect(whatsappDigits("")).toBeNull();
    expect(whatsappDigits("12345")).toBeNull();
    expect(whatsappLink(null, "hi")).toBeNull();
  });

  it("writes the message into the link", () => {
    expect(whatsappLink("0244000000", "Hi Ama, your order is on the way")).toBe(
      "https://wa.me/233244000000?text=Hi%20Ama%2C%20your%20order%20is%20on%20the%20way",
    );
  });
});

describe("quotes and set-up", () => {
  it("names the device in plain words", () => {
    expect(
      quoteDeviceLabel({
        breakdown: { devices: [{ label: "iPhone 15 Pro 256GB" }] },
        target_new_device_label: null,
      }),
    ).toBe("iPhone 15 Pro 256GB");
    expect(
      quoteDeviceLabel({
        breakdown: { devices: [{ label: "iPhone 12" }, { label: "iPhone 11" }, { label: "iPad" }] },
        target_new_device_label: null,
      }),
    ).toBe("iPhone 12 and 2 more");
    expect(quoteDeviceLabel({ breakdown: null, target_new_device_label: null })).toBe(
      "Phone trade-in",
    );
  });

  it("ticks the set-up list from real data", () => {
    const empty = setupChecklist({ hasStock: false, orderCount: 0, quotesHandled: 0 });
    expect(empty.every((i) => !i.done)).toBe(true);
    const some = setupChecklist({ hasStock: true, orderCount: 3, quotesHandled: 0 });
    expect(some.map((i) => i.done)).toEqual([true, true, false]);
  });
});
