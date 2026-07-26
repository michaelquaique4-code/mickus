import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Reveal } from "@/components/motion/Reveal";
import { ProductCard } from "@/components/site/ProductCard";
import { categories, products, type Condition } from "@/lib/products";

export const Route = createFileRoute("/shop/")({
  head: () => ({
    meta: [
      { title: "Shop — New & UK Used Devices | M.tech Electronics" },
      {
        name: "description",
        content:
          "Browse phones, laptops, audio and wearables. Filter by brand new or UK used, all bench-checked and delivered nationwide.",
      },
      { property: "og:title", content: "Shop — New & UK Used Devices | M.tech Electronics" },
      {
        property: "og:description",
        content: "Filter by brand new or UK used. Every unit bench-checked before delivery.",
      },
    ],
  }),
  component: ShopPage,
});

type ConditionFilter = Condition | "all";

function ShopPage() {
  const [condition, setCondition] = useState<ConditionFilter>("all");
  const [category, setCategory] = useState<string>("all");

  const visible = useMemo(
    () =>
      products.filter(
        (p) =>
          (condition === "all" || p.condition === condition) &&
          (category === "all" || p.category === category),
      ),
    [condition, category],
  );

  const chip = (active: boolean) =>
    `rounded-full border px-4 py-2 text-xs font-bold tracking-[0.14em] uppercase transition-colors ${
      active ? "border-ink bg-ink text-paper" : "border-ink/15 text-ink hover:border-ink"
    }`;

  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 pb-24 pt-32 sm:px-6 sm:pt-40">
      <Reveal>
        <p className="eyebrow text-muted-foreground">The shop</p>
        <h1 className="display-lg mt-4 max-w-3xl text-[clamp(2.25rem,6vw,4.5rem)] text-ink">
          Everything on the bench, priced honestly.
        </h1>
      </Reveal>

      <div className="sticky top-24 z-30 -mx-4 mt-10 bg-paper/85 px-4 py-3 backdrop-blur-xl sm:-mx-6 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs tracking-[0.2em] text-muted-foreground uppercase">
            Condition
          </span>
          {(["all", "new", "uk-used"] as ConditionFilter[]).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setCondition(value)}
              className={chip(condition === value)}
              aria-pressed={condition === value}
            >
              {value === "all" ? "All" : value === "new" ? "Brand new" : "UK used"}
            </button>
          ))}
          <span className="ml-4 mr-1 text-xs tracking-[0.2em] text-muted-foreground uppercase">
            Type
          </span>
          {["all", ...categories].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setCategory(value)}
              className={chip(category === value)}
              aria-pressed={category === value}
            >
              {value === "all" ? "All" : value}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-6 text-sm text-muted-foreground">
        {visible.length} device{visible.length === 1 ? "" : "s"} available
      </p>

      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {visible.map((product, i) => (
          <Reveal key={product.slug} delay={(i % 4) * 80} from="scale">
            <ProductCard product={product} />
          </Reveal>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="mt-16 text-center text-muted-foreground">
          Nothing matches that combination yet — try another filter.
        </p>
      ) : null}
    </div>
  );
}