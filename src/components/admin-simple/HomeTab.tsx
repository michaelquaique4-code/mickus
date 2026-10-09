import { Check, Circle } from "lucide-react";
import { money, setupChecklist, summariseToday, type SimpleTab } from "@/lib/admin-simple";
import { cn } from "@/lib/utils";
import type { SimpleData } from "./data";
import { btn, Failed, Skeleton } from "./parts";

const TIPS = [
  "Reply to a trade-in quote within an hour. Customers usually go with whoever answers first.",
  "Mark orders as sent as soon as they leave. Customers stop asking where their phone is.",
  "Keep stock numbers honest. A phone shown as available that isn't costs you a customer.",
  "Share one phone's page on WhatsApp status. It sells better than a long list.",
];

export function HomeTab({ data, go }: { data: SimpleData; go: (t: SimpleTab) => void }) {
  const { orders, tradeins, products, orderList, quoteList, productList } = data;

  if (orders.isError || tradeins.isError || products.isError) {
    return (
      <Failed
        what="your shop"
        onRetry={() => {
          void orders.refetch();
          void tradeins.refetch();
          void products.refetch();
        }}
      />
    );
  }
  if (!orders.data || !tradeins.data || !products.data) return <Skeleton />;

  const lowStock = productList.filter((p) => p.stockStatus === "low_stock").length;
  const today = summariseToday({ orders: orderList, quotes: quoteList, lowStockCount: lowStock });
  const week = Date.now() - 7 * 86400000;
  const lastWeek = orderList.filter(
    (o) => o.paymentStatus === "paid" && new Date(o.createdAt).getTime() >= week,
  );
  const weekTotal = lastWeek.reduce((s, o) => s + o.totalGhs, 0);

  const checklist = setupChecklist({
    hasStock: productList.some((p) => p.unlimited || p.totalStock > 0),
    orderCount: orderList.length,
    quotesHandled: quoteList.filter((q) => ["accepted", "declined", "verified"].includes(q.status))
      .length,
  });
  const remaining = checklist.filter((c) => !c.done);
  const tip = TIPS[new Date().getDate() % TIPS.length];

  return (
    <div className="space-y-5">
      <section className="rounded-3xl bg-ink p-6 text-paper theme-fixed">
        <p className="t-caption font-semibold tracking-wide text-paper/60 uppercase">Today</p>
        <p className="t-display mt-2 text-primary">{money(today.revenueToday)}</p>
        <p className="t-secondary text-paper/70">paid today</p>
        <p className="t-body mt-4 text-paper/90">{today.sentence}</p>
        {today.next.tab ? (
          <button
            type="button"
            onClick={() => go(today.next.tab as SimpleTab)}
            className={cn(btn("yellow"), "mt-5 w-full sm:w-auto")}
          >
            {today.next.label}
          </button>
        ) : (
          <p className="t-secondary mt-5 inline-flex items-center gap-2 font-semibold text-primary">
            <Check className="size-4" aria-hidden="true" /> {today.next.label}
          </p>
        )}
      </section>

      <section className="rounded-3xl bg-card p-6">
        <h2 className="t-sub text-ink">This week</h2>
        <p className="t-body mt-1 text-muted-foreground">
          {lastWeek.length === 0
            ? "No paid orders in the last 7 days."
            : `${lastWeek.length} paid ${lastWeek.length === 1 ? "order" : "orders"} in the last 7 days, ${money(weekTotal)} in total.`}
        </p>
        <p className="t-secondary mt-1 text-muted-foreground">
          {today.onTheWay > 0
            ? `${today.onTheWay} ${today.onTheWay === 1 ? "order is" : "orders are"} on the way to customers.`
            : "Nothing is on the way right now."}
        </p>
      </section>

      {remaining.length > 0 ? (
        <section className="rounded-3xl bg-card p-6" aria-labelledby="setup-h">
          <h2 id="setup-h" className="t-sub text-ink">
            Getting started
          </h2>
          <p className="t-secondary text-muted-foreground">
            {checklist.length - remaining.length} of {checklist.length} done. This ticks itself.
          </p>
          <ul className="mt-3 divide-y divide-ink/10">
            {checklist.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  disabled={c.done || !c.tab}
                  onClick={() => c.tab && go(c.tab)}
                  className="flex min-h-14 w-full items-start gap-3 py-3 text-left disabled:cursor-default"
                >
                  {c.done ? (
                    <Check className="mt-0.5 size-5 shrink-0 text-ink" aria-hidden="true" />
                  ) : (
                    <Circle className="mt-0.5 size-5 shrink-0 text-ink/40" aria-hidden="true" />
                  )}
                  <span>
                    <span
                      className={cn(
                        "t-body block font-semibold",
                        c.done ? "text-muted-foreground line-through" : "text-ink",
                      )}
                    >
                      {c.label}
                      {c.done ? <span className="sr-only"> (done)</span> : null}
                    </span>
                    {!c.done ? (
                      <span className="t-secondary block text-muted-foreground">{c.hint}</span>
                    ) : null}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="rounded-3xl bg-muted p-6">
        <h2 className="t-secondary font-bold text-ink">Tip</h2>
        <p className="t-body mt-1 text-ink/80">{tip}</p>
      </section>
    </div>
  );
}
