import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Minus, Plus, Search } from "lucide-react";
import { AdaptiveSheet } from "@/components/ui/adaptive-sheet";
import { getAdminProduct, patchVariant } from "@/lib/products.functions";
import { variantLabel, type ProductCard } from "@/lib/products-types";
import { searchItems } from "@/lib/search";
import { cn } from "@/lib/utils";
import { KEYS, type SimpleData } from "./data";
import { Chips, Failed, Skeleton, Teach } from "./parts";

type Filter = "low" | "all";

function stockWords(p: ProductCard) {
  if (p.unlimited) return "Always available";
  if (p.stockStatus === "draft") return "Hidden from the shop";
  if (p.totalStock === 0) return "None left";
  return `${p.totalStock} in stock`;
}

export function StockTab({ data }: { data: SimpleData }) {
  const { products, productList } = data;
  const [filter, setFilter] = useState<Filter>("low");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<ProductCard | null>(null);

  const low = productList.filter(
    (p) => p.stockStatus === "low_stock" || p.stockStatus === "out_of_stock",
  );
  const shown = useMemo(() => {
    const base = filter === "low" && !q.trim() ? low : productList;
    return searchItems(base, q, (p) => `${p.name} ${p.seriesName}`);
  }, [filter, q, productList, low]);

  if (products.isError) return <Failed what="stock" onRetry={() => void products.refetch()} />;
  if (!products.data) return <Skeleton />;

  if (productList.length === 0) {
    return (
      <Teach
        title="No products yet"
        why="Products are the phones and devices you sell. Add them in the full system, then come back here to keep your stock numbers right."
      />
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="t-heading text-ink">Stock</h1>
      <div className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Search your products"
          placeholder="Search, e.g. iphone 15 pro"
          className="min-h-12 w-full rounded-full border border-ink/15 bg-background pr-4 pl-11 text-base text-ink placeholder:text-muted-foreground focus:border-ink focus:outline-none"
        />
      </div>
      {!q.trim() ? (
        <Chips
          label="Show products"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "low", label: "Running low", count: low.length },
            { value: "all", label: "Everything", count: productList.length },
          ]}
        />
      ) : null}

      {shown.length === 0 ? (
        <Teach
          title={q.trim() ? `Nothing matches “${q.trim()}”` : "Nothing is running low"}
          why={
            q.trim()
              ? "Try fewer words, or check the spelling."
              : "Every product has enough stock. You'll see it here when one runs low."
          }
        />
      ) : (
        <ul className="space-y-2">
          {shown.slice(0, 80).map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => setOpen(p)}
                className="flex min-h-16 w-full items-center gap-3 rounded-3xl bg-card p-3 text-left transition-colors hover:bg-muted active:scale-[0.99]"
              >
                <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-2xl bg-muted">
                  {p.imageUrl ? (
                    <img
                      src={p.imageUrl}
                      alt=""
                      loading="lazy"
                      className="size-full object-contain"
                    />
                  ) : null}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="t-body block truncate font-semibold text-ink">{p.name}</span>
                  <span
                    className={cn(
                      "t-secondary block",
                      p.stockStatus === "out_of_stock" || p.stockStatus === "low_stock"
                        ? "font-semibold text-ink"
                        : "text-muted-foreground",
                    )}
                  >
                    {stockWords(p)}
                  </span>
                </span>
                <span className="t-secondary shrink-0 font-semibold text-ink/60">Change</span>
              </button>
            </li>
          ))}
          {shown.length > 80 ? (
            <li className="t-secondary py-2 text-center text-muted-foreground">
              Showing 80 of {shown.length}. Search to narrow it down.
            </li>
          ) : null}
        </ul>
      )}

      <AdaptiveSheet open={!!open} onClose={() => setOpen(null)} title={open?.name ?? ""}>
        {open ? <StockEditor product={open} /> : null}
      </AdaptiveSheet>
    </div>
  );
}

function StockEditor({ product }: { product: ProductCard }) {
  const load = useServerFn(getAdminProduct);
  const qc = useQueryClient();
  const detail = useQuery({
    queryKey: ["simple", "product", product.id],
    queryFn: () => load({ data: { id: product.id } }),
  });

  if (detail.isError) return <Failed what="this product" onRetry={() => void detail.refetch()} />;
  if (!detail.data) return <Skeleton rows={2} />;
  const variants = detail.data.variants.filter((v) => v.isActive);

  if (variants.length === 0)
    return (
      <p className="t-body text-muted-foreground">
        This product has no versions to count yet. Add them in the full system.
      </p>
    );

  return (
    <div>
      <p className="t-secondary mb-3 text-muted-foreground">
        Type or tap to set how many you have. It saves as you go.
      </p>
      <ul className="divide-y divide-ink/10">
        {variants.map((v) => (
          <VariantRow
            key={v.id}
            id={v.id}
            label={variantLabel(v)}
            quantity={v.stockQuantity}
            unlimited={v.unlimitedStock}
            onSaved={() => {
              void qc.invalidateQueries({ queryKey: KEYS.products });
            }}
          />
        ))}
      </ul>
    </div>
  );
}

function VariantRow({
  id,
  label,
  quantity,
  unlimited,
  onSaved,
}: {
  id: string;
  label: string;
  quantity: number;
  unlimited: boolean;
  onSaved: () => void;
}) {
  const save = useServerFn(patchVariant);
  const [n, setN] = useState(quantity);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");

  useEffect(() => setN(quantity), [quantity]);

  async function commit(next: number, previous: number) {
    const clean = Math.max(0, Math.min(999999, Math.round(next)));
    setN(clean);
    setState("saving");
    try {
      await save({ data: { id, stockQuantity: clean } });
      setState("saved");
      onSaved();
      if (clean !== previous)
        toast(`${label}: now ${clean}`, {
          duration: 6000,
          action: {
            label: "Undo",
            onClick: () => {
              setN(previous);
              void save({ data: { id, stockQuantity: previous } }).then(onSaved);
            },
          },
        });
    } catch {
      setN(previous);
      setState("error");
      toast.error("That didn't save. Check your connection and try again.");
    }
  }

  const stepper =
    "grid size-11 place-items-center rounded-full border border-ink/15 text-ink transition-colors hover:border-ink active:scale-95 disabled:opacity-40";

  return (
    <li className="flex min-h-16 items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="t-body font-semibold text-ink">{label}</p>
        <p className="t-caption text-muted-foreground" role="status" aria-live="polite">
          {unlimited
            ? "Always available (set in the full system)"
            : state === "saving"
              ? "Saving…"
              : state === "saved"
                ? "Saved"
                : state === "error"
                  ? "Not saved"
                  : n === 0
                    ? "None left"
                    : `${n} in stock`}
        </p>
      </div>
      {unlimited ? null : (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label={`One less ${label}`}
            disabled={n <= 0}
            onClick={() => void commit(n - 1, n)}
            className={stepper}
          >
            <Minus className="size-4" aria-hidden="true" />
          </button>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            aria-label={`How many ${label}`}
            value={n}
            onChange={(e) => setN(Number(e.target.value))}
            onBlur={() => n !== quantity && void commit(n, quantity)}
            className="min-h-11 w-16 rounded-xl border border-ink/15 bg-background text-center text-base font-semibold text-ink focus:border-ink focus:outline-none"
          />
          <button
            type="button"
            aria-label={`One more ${label}`}
            onClick={() => void commit(n + 1, n)}
            className={stepper}
          >
            <Plus className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </li>
  );
}
