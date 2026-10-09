import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getAdminOrders, getStoreOverview } from "@/lib/catalog.functions";
import { listAdminProducts } from "@/lib/products.functions";
import { getAdminOverview } from "@/lib/tradein.functions";
import { listSubscribers } from "@/lib/account.functions";
import type { SimpleOrder, SimpleQuote } from "@/lib/admin-simple";

export const KEYS = {
  orders: ["simple", "orders"],
  products: ["simple", "products"],
  quotes: ["simple", "tradeins"],
  people: ["simple", "people"],
  overview: ["simple", "overview"],
} as const;

/**
 * Every list the Simple console shows, loaded with the same server functions the full console uses,
 * so both views always show the same orders, stock and quotes. Refreshes quietly every minute.
 */
export function useSimpleData() {
  const loadOverview = useServerFn(getStoreOverview);
  const loadOrders = useServerFn(getAdminOrders);
  const loadAdmin = useServerFn(getAdminOverview);
  const loadProducts = useServerFn(listAdminProducts);
  const loadPeople = useServerFn(listSubscribers);
  const live = { refetchInterval: 60_000, staleTime: 15_000 } as const;

  const overview = useQuery({ queryKey: KEYS.overview, queryFn: () => loadOverview(), ...live });
  const orders = useQuery({
    queryKey: KEYS.orders,
    queryFn: () => loadOrders({ data: { status: null } }),
    ...live,
  });
  const tradeins = useQuery({ queryKey: KEYS.quotes, queryFn: () => loadAdmin(), ...live });
  const products = useQuery({ queryKey: KEYS.products, queryFn: () => loadProducts(), ...live });
  const people = useQuery({ queryKey: KEYS.people, queryFn: () => loadPeople(), ...live });

  return {
    overview,
    orders,
    tradeins,
    products,
    people,
    orderList: (orders.data ?? []) as SimpleOrder[],
    quoteList: (tradeins.data?.quotes ?? []) as unknown as SimpleQuote[],
    productList: products.data ?? [],
    peopleList: people.data ?? [],
    /** The most recent time any list finished loading. */
    updatedAt: Math.max(
      overview.dataUpdatedAt,
      orders.dataUpdatedAt,
      tradeins.dataUpdatedAt,
      products.dataUpdatedAt,
    ),
  };
}

export type SimpleData = ReturnType<typeof useSimpleData>;

/** "just now", "3 min ago", "2 h ago": enough to know the screen is current. */
export function ago(ms: number, now = Date.now()) {
  if (!ms) return "never";
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 45) return "just now";
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return `${Math.round(s / 86400)} days ago`;
}

/** "Today 2:15 pm", "Yesterday 9:02 am", "3 Oct". */
export function when(iso: string, now = new Date()) {
  const d = new Date(iso);
  const time = d.toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true });
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const that = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diff = Math.round((day - that) / 86400000);
  if (diff === 0) return `Today ${time}`;
  if (diff === 1) return `Yesterday ${time}`;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}
