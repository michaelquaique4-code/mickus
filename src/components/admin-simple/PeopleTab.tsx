import { useMemo, useState } from "react";
import { MessageCircle } from "lucide-react";
import { money, whatsappLink } from "@/lib/admin-simple";
import { searchItems } from "@/lib/search";
import type { SimpleData } from "./data";
import { btn, Chips, Failed, Skeleton, Teach } from "./parts";

type View = "customers" | "updates";

type Customer = {
  key: string;
  name: string;
  phone: string;
  spent: number;
  orders: number;
  last: string;
};

export function PeopleTab({ data }: { data: SimpleData }) {
  const { orders, people, orderList, peopleList } = data;
  const [view, setView] = useState<View>("customers");
  const [q, setQ] = useState("");

  // Customers are whoever has paid, grouped by phone number (or email when there's none), best first.
  const customers = useMemo(() => {
    const by = new Map<string, Customer>();
    for (const o of orderList) {
      if (o.paymentStatus !== "paid" || o.status === "cancelled") continue;
      const key = (o.phone || o.email).replace(/\s/g, "").toLowerCase();
      const c = by.get(key) ?? {
        key,
        name: o.customerName,
        phone: o.phone,
        spent: 0,
        orders: 0,
        last: o.createdAt,
      };
      c.spent += o.totalGhs;
      c.orders += 1;
      if (o.createdAt > c.last) c.last = o.createdAt;
      by.set(key, c);
    }
    return [...by.values()].sort((a, b) => b.spent - a.spent);
  }, [orderList]);

  const topCut = Math.max(1, Math.ceil(customers.length * 0.1));
  const shownCustomers = searchItems(customers, q, (c) => `${c.name} ${c.phone}`);

  if (orders.isError) return <Failed what="people" onRetry={() => void orders.refetch()} />;
  if (!orders.data) return <Skeleton />;

  return (
    <div className="space-y-4">
      <h1 className="t-heading text-ink">People</h1>
      <Chips
        label="Show"
        value={view}
        onChange={setView}
        options={[
          { value: "customers", label: "Customers", count: customers.length },
          {
            value: "updates",
            label: "Updates list",
            count: peopleList.filter((p) => p.is_subscribed).length,
          },
        ]}
      />

      {view === "customers" ? (
        customers.length === 0 ? (
          <Teach
            title="Your customers will appear here"
            why="Everyone who pays for an order is listed here, with the biggest spenders first, so you know who to look after."
          />
        ) : (
          <>
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label="Search your customers"
              placeholder="Search by name or number"
              className="min-h-12 w-full rounded-full border border-ink/15 bg-background px-4 text-base text-ink placeholder:text-muted-foreground focus:border-ink focus:outline-none"
            />
            <ul className="space-y-2">
              {shownCustomers.slice(0, 100).map((c) => {
                const rank = customers.indexOf(c);
                const wa = whatsappLink(c.phone, `Hi ${c.name.split(" ")[0]}, this is M.tech. `);
                return (
                  <li
                    key={c.key}
                    className="flex items-center justify-between gap-3 rounded-3xl bg-card p-4"
                  >
                    <div className="min-w-0">
                      <p className="t-body truncate font-semibold text-ink">
                        {c.name}
                        {rank < topCut && customers.length >= 3 ? (
                          <span className="t-caption ml-2 rounded-full bg-primary px-2 py-0.5 font-bold text-ink">
                            Top customer
                          </span>
                        ) : null}
                      </p>
                      <p className="t-secondary text-muted-foreground">
                        {money(c.spent)} across {c.orders} {c.orders === 1 ? "order" : "orders"}
                      </p>
                    </div>
                    {wa ? (
                      <a
                        href={wa}
                        target="_blank"
                        rel="noreferrer"
                        className={btn("line")}
                        aria-label={`WhatsApp ${c.name}`}
                      >
                        <MessageCircle className="size-4" aria-hidden="true" />
                      </a>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </>
        )
      ) : people.isError ? (
        <Failed what="your updates list" onRetry={() => void people.refetch()} />
      ) : peopleList.length === 0 ? (
        <Teach
          title="Nobody has signed up for updates yet"
          why="People who ask to hear about new stock and prices on your shop are listed here. Only message those who said yes."
        />
      ) : (
        <>
          <p className="t-secondary text-muted-foreground">
            These people asked to hear from you. Only message those marked as signed up.
          </p>
          <ul className="space-y-2">
            {peopleList.slice(0, 100).map((p) => {
              const wa = p.is_subscribed
                ? whatsappLink(
                    p.phone,
                    `Hi ${(p.full_name ?? "there").split(" ")[0]}, this is M.tech. `,
                  )
                : null;
              return (
                <li
                  key={p.id}
                  className="flex items-center justify-between gap-3 rounded-3xl bg-card p-4"
                >
                  <div className="min-w-0">
                    <p className="t-body truncate font-semibold text-ink">
                      {p.full_name ?? p.email}
                    </p>
                    <p className="t-secondary truncate text-muted-foreground">
                      {p.is_subscribed ? p.phone || p.email : "Unsubscribed. Don't message"}
                    </p>
                  </div>
                  {wa ? (
                    <a
                      href={wa}
                      target="_blank"
                      rel="noreferrer"
                      className={btn("line")}
                      aria-label={`WhatsApp ${p.full_name ?? p.email}`}
                    >
                      <MessageCircle className="size-4" aria-hidden="true" />
                    </a>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
