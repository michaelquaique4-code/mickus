import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { LayoutGrid, List, Plus, Search, SlidersHorizontal } from "lucide-react";
import { listAdminProducts } from "@/lib/products.functions";
import { formatGhs, stockStatusMeta, type ProductCard } from "@/lib/products-types";

export const Route = createFileRoute("/_authenticated/admin/products/")({
  head: () => ({
    meta: [
      { title: "Products | M.tech admin" },
      {
        name: "description",
        content: "Manage M.tech product listings, variants, stock and orders.",
      },
      { property: "og:title", content: "Products | M.tech admin" },
      { property: "og:description", content: "Internal product management console." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProductsPage,
});

function ProductsPage() {
  const load = useServerFn(listAdminProducts);
  const [products, setProducts] = useState<ProductCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"grid" | "list">("grid");
  const [statusFilter, setStatusFilter] = useState<"all" | "live" | "draft">("all");
  const [category, setCategory] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setProducts(await load());
    } catch {
      toast.error("Couldn't load products. Are you signed in as staff?");
    } finally {
      setLoading(false);
    }
  }, [load]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const categories = useMemo(
    () => Array.from(new Set(products.map((p) => p.seriesName))).sort(),
    [products],
  );

  const filtered = useMemo(
    () =>
      products.filter((p) => {
        if (statusFilter !== "all" && p.status !== statusFilter) return false;
        if (category !== "all" && p.seriesName !== category) return false;
        if (stockFilter !== "all" && p.stockStatus !== stockFilter) return false;
        if (query && !`${p.name} ${p.seriesName}`.toLowerCase().includes(query.toLowerCase()))
          return false;
        return true;
      }),
    [products, statusFilter, category, stockFilter, query],
  );

  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 pb-24 pt-32 sm:px-6 sm:pt-40">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow text-muted-foreground">Store admin</p>
          <h1 className="display-lg mt-3 text-[clamp(2rem,5vw,3.25rem)] text-ink">Products</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-full border border-ink/15 p-1">
            {(["all", "live", "draft"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`rounded-full px-4 py-1.5 text-xs font-bold tracking-[0.12em] uppercase transition-colors ${
                  statusFilter === s ? "bg-ink text-paper" : "text-ink/60 hover:text-ink"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
          <Link
            to="/admin/dashboard"
            className="rounded-full border border-ink/15 px-5 py-2.5 text-xs font-bold tracking-[0.14em] text-ink uppercase hover:border-ink"
          >
            + New product
          </Link>
        </div>
      </div>

      <div className="sticky top-24 z-30 -mx-4 mt-8 flex flex-wrap items-center gap-2 bg-paper/85 px-4 py-3 backdrop-blur-xl sm:-mx-6 sm:px-6">
        <div className="flex rounded-full border border-ink/15 p-1">
          <button
            type="button"
            aria-label="Grid view"
            onClick={() => setView("grid")}
            className={`grid size-8 place-items-center rounded-full ${view === "grid" ? "bg-ink text-paper" : "text-ink/60"}`}
          >
            <LayoutGrid className="size-4" />
          </button>
          <button
            type="button"
            aria-label="List view"
            onClick={() => setView("list")}
            className={`grid size-8 place-items-center rounded-full ${view === "list" ? "bg-ink text-paper" : "text-ink/60"}`}
          >
            <List className="size-4" />
          </button>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            className="flex items-center gap-2 rounded-full border border-ink/15 px-4 py-2 text-xs font-bold tracking-[0.12em] text-ink uppercase hover:border-ink"
          >
            <SlidersHorizontal className="size-3.5" /> Filter
          </button>
          {filtersOpen ? (
            <div className="absolute left-0 top-12 z-40 w-64 rounded-2xl border border-ink/10 bg-card p-4 shadow-xl">
              <label className="text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-2 w-full rounded-xl border border-ink/15 bg-card px-3 py-2 text-sm"
              >
                <option value="all">All categories</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <label className="mt-4 block text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">
                Stock level
              </label>
              <select
                value={stockFilter}
                onChange={(e) => setStockFilter(e.target.value)}
                className="mt-2 w-full rounded-xl border border-ink/15 bg-card px-3 py-2 text-sm"
              >
                <option value="all">Any</option>
                <option value="in_stock">In stock</option>
                <option value="low_stock">Low stock</option>
                <option value="out_of_stock">Out of stock</option>
                <option value="draft">Draft</option>
              </select>
            </div>
          ) : null}
        </div>

        <div className="relative min-w-[12rem] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products"
            className="w-full rounded-full border border-ink/15 bg-card py-2 pl-9 pr-4 text-sm text-ink outline-none focus:border-ink"
          />
        </div>
      </div>

      {loading ? <p className="mt-10 text-muted-foreground">Loading products…</p> : null}

      {!loading && filtered.length === 0 ? (
        <div className="mt-16 rounded-[28px] border border-dashed border-ink/20 p-16 text-center">
          <p className="text-lg font-extrabold tracking-[-0.03em] text-ink">No products match</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Try clearing the filters, or add a model from the catalog console.
          </p>
        </div>
      ) : null}

      {!loading && filtered.length > 0 && view === "grid" ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => {
            const meta = stockStatusMeta(p.stockStatus);
            return (
              <Link
                key={p.id}
                to="/admin/products/$productId"
                params={{ productId: p.id }}
                className="group rounded-[28px] border border-ink/10 bg-card p-4 transition-transform duration-300 hover:-translate-y-1 hover:border-ink/25"
              >
                <div className="aspect-square overflow-hidden rounded-2xl bg-ink/5">
                  {p.imageUrl ? (
                    <img
                      src={p.imageUrl}
                      alt={p.name}
                      loading="lazy"
                      className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : null}
                </div>
                <p className="mt-4 font-extrabold tracking-[-0.02em] text-ink">{p.name}</p>
                <p className="mt-1 text-xs text-muted-foreground">{p.seriesName}</p>
                <div className="mt-2 flex items-center justify-between">
                  <span className={`flex items-center gap-2 text-xs font-semibold ${meta.text}`}>
                    <span className={`size-2 rounded-full ${meta.dot}`} /> {meta.label}
                  </span>
                  <span className="text-xs font-bold text-ink">
                    {p.minPrice === null ? "—" : formatGhs(p.minPrice)}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      ) : null}

      {!loading && filtered.length > 0 && view === "list" ? (
        <div className="mt-8 overflow-x-auto rounded-[28px] border border-ink/10 bg-card">
          <table className="w-full min-w-[54rem] text-sm">
            <thead className="border-b border-ink/10 text-left text-xs tracking-[0.12em] text-muted-foreground uppercase">
              <tr>
                <th className="p-4">Product</th>
                <th className="p-4">Category</th>
                <th className="p-4">Price range</th>
                <th className="p-4">Stock</th>
                <th className="p-4">Status</th>
                <th className="p-4">Updated</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const meta = stockStatusMeta(p.stockStatus);
                return (
                  <tr
                    key={p.id}
                    className="border-b border-ink/5 last:border-0 hover:bg-ink/[0.03]"
                  >
                    <td className="p-4">
                      <Link
                        to="/admin/products/$productId"
                        params={{ productId: p.id }}
                        className="flex items-center gap-3 font-semibold text-ink"
                      >
                        <span className="size-10 overflow-hidden rounded-xl bg-ink/5">
                          {p.imageUrl ? (
                            <img
                              src={p.imageUrl}
                              alt=""
                              loading="lazy"
                              className="size-full object-cover"
                            />
                          ) : null}
                        </span>
                        {p.name}
                      </Link>
                    </td>
                    <td className="p-4 text-muted-foreground">{p.seriesName}</td>
                    <td className="p-4 text-ink">
                      {p.minPrice === null
                        ? "—"
                        : p.minPrice === p.maxPrice
                          ? formatGhs(p.minPrice)
                          : `${formatGhs(p.minPrice)} – ${formatGhs(p.maxPrice ?? p.minPrice)}`}
                    </td>
                    <td className="p-4 text-ink">{p.unlimited ? "Unlimited" : p.totalStock}</td>
                    <td className="p-4">
                      <span
                        className={`flex items-center gap-2 text-xs font-semibold ${meta.text}`}
                      >
                        <span className={`size-2 rounded-full ${meta.dot}`} /> {meta.label}
                      </span>
                    </td>
                    <td className="p-4 text-muted-foreground">
                      {new Date(p.updatedAt).toLocaleDateString("en-GB")}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}

      <p className="mt-10 flex items-center gap-2 text-xs text-muted-foreground">
        <Plus className="size-3.5" /> New models and series are created in the catalog console.
      </p>
    </div>
  );
}
