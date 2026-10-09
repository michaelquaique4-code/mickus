import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";
import { Search, X } from "lucide-react";
import { Reveal } from "@/components/motion/Reveal";
import { DeviceCard, SeriesCard } from "@/components/site/CatalogCards";
import { RouteError } from "@/components/site/RouteError";
import { getDeviceIndex, getSeriesList } from "@/lib/catalog.functions";
import { WHATSAPP_NUMBER } from "@/lib/paystack";
import { searchItems } from "@/lib/search";
import { SHOP_TYPES, isShopType, typeOfSeries, type ShopType } from "@/lib/shop-types";
import { cn } from "@/lib/utils";

type ShopSearch = { q?: string; type?: ShopType; stock?: boolean };

export const Route = createFileRoute("/shop/")({
  // The filters live in the address, so Back and refresh return to exactly the same view.
  validateSearch: (s: Record<string, unknown>): ShopSearch => ({
    q: typeof s.q === "string" && s.q.trim() ? s.q.slice(0, 80) : undefined,
    type: isShopType(s.type) ? s.type : undefined,
    stock: s.stock === true || s.stock === "true" ? true : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Shop iPhone, Apple Watch, iPad, MacBook & AirPods | M.tech Electronics" },
      {
        name: "description",
        content:
          "Browse every model we sell, brand new and UK used, priced in cedis and delivered across Ghana.",
      },
      {
        property: "og:title",
        content: "Shop iPhone, Apple Watch, iPad, MacBook & AirPods | M.tech Electronics",
      },
      {
        property: "og:description",
        content: "Every model on the bench, priced in cedis. Brand new and UK used.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: async () => {
    const [series, index] = await Promise.all([getSeriesList(), getDeviceIndex()]);
    return { series, index };
  },
  errorComponent: () => (
    <RouteError message="The catalogue didn't load. Check your connection and try again." />
  ),
  component: ShopPage,
});

function ShopPage() {
  const { series, index } = Route.useLoaderData();
  const { q = "", type, stock } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const set = (next: Partial<ShopSearch>) =>
    navigate({ search: (prev: ShopSearch) => ({ ...prev, ...next }), replace: true });

  const searching = q.trim().length > 0;

  const devices = useMemo(() => {
    const pool = index.filter(
      (d) => (!type || typeOfSeries(d.seriesSlug) === type) && (!stock || d.inStock),
    );
    return searchItems(pool, q, (d) => `${d.name} ${d.seriesName}`);
  }, [index, q, type, stock]);

  const families = useMemo(
    () =>
      series.filter((s) => {
        if (type && typeOfSeries(s.slug) !== type) return false;
        if (stock) return index.some((d) => d.seriesSlug === s.slug && d.inStock);
        return true;
      }),
    [series, index, type, stock],
  );

  const inStockCount = index.filter((d) => d.inStock).length;
  const resultCount = searching ? devices.length : families.length;

  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 pt-28 pb-24 sm:px-6 sm:pt-36">
      <Reveal>
        <p className="eyebrow text-muted-foreground">The shop</p>
        <h1 className="t-display mt-3 max-w-3xl text-ink">What are you looking for?</h1>
        <p className="t-body mt-3 max-w-xl text-muted-foreground">
          Brand new and UK used, priced in cedis. Every used phone is opened, tested and graded
          before we list it.
        </p>
      </Reveal>

      <div className="relative mt-8 max-w-2xl">
        <Search
          className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 text-ink/50"
          aria-hidden="true"
        />
        <input
          type="search"
          value={q}
          onChange={(e) => set({ q: e.target.value })}
          placeholder="Try: iphone 15 pro max, macbook air, airpods"
          aria-label="Search the shop"
          autoComplete="off"
          enterKeyHint="search"
          className="min-h-14 w-full rounded-full border border-ink/15 bg-card pr-14 pl-13 text-ink outline-none transition-colors placeholder:text-muted-foreground focus:border-ink focus-visible:ring-2 focus-visible:ring-primary"
        />
        {q ? (
          <button
            type="button"
            onClick={() => set({ q: undefined })}
            aria-label="Clear search"
            className="absolute top-1/2 right-2 grid size-11 -translate-y-1/2 place-items-center rounded-full text-ink/60 hover:bg-ink/10"
          >
            <X className="size-4" />
          </button>
        ) : null}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div
          role="group"
          aria-label="Type of device"
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
        >
          {[{ value: undefined, label: "All" }, ...SHOP_TYPES].map((t) => {
            const active = type === t.value;
            return (
              <button
                key={t.label}
                type="button"
                aria-pressed={active}
                onClick={() => set({ type: t.value })}
                className={cn(
                  "t-secondary min-h-11 shrink-0 rounded-full border px-4 font-semibold transition-colors active:scale-95",
                  active
                    ? "border-ink bg-ink text-paper"
                    : "border-ink/15 bg-card text-ink hover:border-ink",
                )}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4 flex min-h-11 w-fit items-center gap-3">
        <button
          id="stock-switch"
          type="button"
          role="switch"
          aria-checked={!!stock}
          onClick={() => set({ stock: stock ? undefined : true })}
          className={cn(
            "relative h-7 w-12 shrink-0 rounded-full transition-colors",
            stock ? "bg-primary" : "bg-ink/20",
          )}
        >
          <span className="sr-only">Only show what is in stock</span>
          <span
            aria-hidden="true"
            className={cn(
              "absolute top-1 left-1 size-5 rounded-full bg-white shadow transition-transform",
              stock && "translate-x-5",
            )}
          />
        </button>
        <label htmlFor="stock-switch" className="t-secondary cursor-pointer text-ink">
          Only what's in stock{" "}
          <span className="text-muted-foreground">
            ({inStockCount} model{inStockCount === 1 ? "" : "s"} ready to ship)
          </span>
        </label>
      </div>

      <p className="t-secondary mt-6 text-muted-foreground" role="status" aria-live="polite">
        {searching
          ? resultCount
            ? `${resultCount} match${resultCount === 1 ? "" : "es"} for “${q.trim()}”`
            : `No match for “${q.trim()}”`
          : `${resultCount} ${resultCount === 1 ? "family" : "families"}. Pick one to see every model.`}
      </p>

      {resultCount === 0 ? (
        <div className="mt-6 max-w-xl rounded-3xl bg-muted p-6">
          <p className="t-sub text-ink">
            {searching ? "We couldn't find that." : "Nothing here yet."}
          </p>
          <p className="t-secondary mt-1 text-muted-foreground">
            {searching
              ? "Check the spelling, or try a shorter name such as “iphone 15”. If it's a model we don't list, we can look for it."
              : stock
                ? "Nothing in this group is in stock right now. Switch off “Only what's in stock” to see everything, or ask us."
                : "This group is being restocked."}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => navigate({ search: {}, replace: true })}
              className="t-secondary inline-flex min-h-11 items-center rounded-full bg-ink px-5 font-semibold text-paper"
            >
              Show everything
            </button>
            <Link
              to="/finder"
              className="t-secondary inline-flex min-h-11 items-center rounded-full border border-ink/15 px-5 font-semibold text-ink"
            >
              Help me choose
            </Link>
            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
                searching
                  ? `Hi M.tech, do you have: ${q.trim()}?`
                  : "Hi M.tech, I need help finding a device.",
              )}`}
              target="_blank"
              rel="noreferrer"
              className="t-secondary inline-flex min-h-11 items-center rounded-full bg-primary px-5 font-bold text-ink"
            >
              Ask on WhatsApp
            </a>
          </div>
        </div>
      ) : searching ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {devices.map((d) => (
            <DeviceCard
              key={d.id}
              seriesSlug={d.seriesSlug}
              headingLevel="h2"
              inStock={d.inStock}
              device={{
                id: d.id,
                name: d.name,
                slug: d.slug,
                description: d.seriesName,
                imageUrl: d.imageUrl,
                fromPriceGhs: d.fromPriceGhs,
                conditions: d.conditions,
              }}
            />
          ))}
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {families.map((s, i) => (
            <Reveal key={s.id} delay={(i % 3) * 60} from="scale">
              <SeriesCard series={s} headingLevel="h2" />
            </Reveal>
          ))}
        </div>
      )}
    </div>
  );
}
