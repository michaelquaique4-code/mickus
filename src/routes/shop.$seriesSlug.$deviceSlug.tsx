import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { imageFit } from "@/lib/image-fit";
import { useMemo, useState } from "react";
import { ChevronLeft, ShieldCheck, Truck, Wrench } from "lucide-react";
import { RouteError } from "@/components/site/RouteError";
import { Reveal } from "@/components/motion/Reveal";
import { Magnetic } from "@/components/motion/Parallax";
import { useCart } from "@/lib/cart";
import {
  formatCedi,
  variantOptionsLabel,
  type DeviceDetail,
  type VariantSummary,
} from "@/lib/catalog-types";
import { WHATSAPP_NUMBER } from "@/lib/paystack";
import { getDevice } from "@/lib/catalog.functions";

export const Route = createFileRoute("/shop/$seriesSlug/$deviceSlug")({
  loader: async ({ params }) => {
    const device = await getDevice({
      data: { seriesSlug: params.seriesSlug, deviceSlug: params.deviceSlug },
    });
    if (!device) throw notFound();
    return device;
  },
  head: ({ loaderData }) => {
    const name = loaderData?.name ?? "Device";
    const title = `${name} in Ghana — Price & Specs | M.tech Electronics`;
    const description =
      loaderData?.description ??
      `Buy the ${name} from M.tech Electronics. Brand new or bench-checked UK used, priced in cedis and delivered.`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "product" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      scripts: loaderData
        ? [
            {
              type: "application/ld+json",
              children: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "Product",
                name: loaderData.name,
                description,
                image: loaderData.images.map((i) => i.url),
                offers: {
                  "@type": "AggregateOffer",
                  priceCurrency: "GHS",
                  lowPrice: Math.min(...loaderData.variants.map((v) => v.priceGhs)),
                  highPrice: Math.max(...loaderData.variants.map((v) => v.priceGhs)),
                  offerCount: loaderData.variants.length,
                  availability: loaderData.variants.some((v) => v.stockQuantity > 0)
                    ? "https://schema.org/InStock"
                    : "https://schema.org/OutOfStock",
                },
              }),
            },
          ]
        : [],
    };
  },
  notFoundComponent: () => (
    <div className="mx-auto max-w-2xl px-6 py-40 text-center">
      <h1 className="display-lg text-3xl text-ink">We don't have that one listed.</h1>
      <Link
        to="/shop"
        className="mt-6 inline-block rounded-full bg-ink px-6 py-3 text-sm font-bold text-paper"
      >
        Back to the shop
      </Link>
    </div>
  ),
  errorComponent: () => (
    <RouteError message="That page didn't load. Check your connection and try again." />
  ),
  component: DevicePage,
});

const uniq = <T,>(values: T[]) => Array.from(new Set(values));

/** Swatch colours for Apple's finishes; unknown names simply show without a dot. */
const COLOUR_DOTS: Record<string, string> = {
  Black: "#1d1d1f",
  Silver: "#dcdde0",
  Glacier: "#a9c8ec",
  Burgundy: "#6b1f2e",
  White: "#f5f5f0",
  "Natural Titanium": "#b9b3a8",
  "Desert Titanium": "#bfa48f",
  "Space Black": "#2c2c2e",
  "Cosmic Orange": "#e5732f",
  "Deep Blue": "#2c4a73",
};

function optionButton(active: boolean) {
  return `rounded-2xl border px-4 py-3 text-left text-sm transition-all duration-300 ${
    active ? "border-ink bg-ink text-paper" : "border-ink/15 text-ink hover:border-ink"
  }`;
}

// Keyed by device so picking another model from the same route starts from a clean selection
// (condition, storage, SIM and gallery state would otherwise carry over from the previous device).
function DevicePage() {
  const device = Route.useLoaderData();
  return <DeviceView key={device.id} device={device} />;
}

/** Phones only: price and the main action stay in reach above the tab bar while the shopper scrolls. */
function BuyBar({
  price,
  inStock,
  hasChoice,
  onAdd,
  askHref,
}: {
  price: string;
  inStock: boolean;
  hasChoice: boolean;
  onAdd: () => void;
  askHref: string;
}) {
  return (
    <div
      className="fixed inset-x-0 z-30 border-t border-ink/10 bg-background/95 px-4 py-3 backdrop-blur-xl md:hidden"
      style={{ bottom: "var(--tabbar-h)" }}
    >
      <div className="mx-auto flex max-w-lg items-center gap-4">
        <div className="min-w-0">
          <p className="t-caption text-muted-foreground">{inStock ? "Your choice" : "Price"}</p>
          <p className="t-sub truncate text-ink">{price}</p>
        </div>
        {inStock ? (
          <button
            type="button"
            onClick={onAdd}
            className="t-secondary ml-auto min-h-12 rounded-full bg-primary px-7 font-bold tracking-[0.04em] text-ink transition-transform active:scale-[0.97]"
          >
            Add to bag
          </button>
        ) : (
          <a
            href={askHref}
            target="_blank"
            rel="noreferrer"
            className="t-secondary ml-auto inline-flex min-h-12 items-center rounded-full bg-primary px-6 font-bold tracking-[0.04em] text-ink transition-transform active:scale-[0.97]"
          >
            {hasChoice ? "Ask if it's in stock" : "Ask for a price"}
          </a>
        )}
      </div>
    </div>
  );
}

function DeviceView({ device }: { device: DeviceDetail }) {
  const { add } = useCart();

  const conditions = uniq(device.variants.map((v) => v.condition));
  const [condition, setCondition] = useState(conditions[0] ?? "new");

  const byCondition = device.variants.filter((v) => v.condition === condition);
  const storages = uniq(byCondition.map((v) => v.storageLabel));
  const [storage, setStorage] = useState<string | null>(storages[0] ?? null);

  const activeStorage = storages.includes(storage) ? storage : (storages[0] ?? null);
  const bySims = byCondition.filter((v) => v.storageLabel === activeStorage);
  const sims = uniq(bySims.map((v) => v.simType));
  const [sim, setSim] = useState<string | null>(sims[0] ?? null);
  const activeSim = sims.includes(sim) ? sim : (sims[0] ?? null);

  const bySimChoice = bySims.filter((v) => v.simType === activeSim);
  const colours = uniq(bySimChoice.map((v) => v.modelVariant));
  const [colour, setColour] = useState<string | null>(colours[0] ?? null);
  const activeColour = colours.includes(colour) ? colour : (colours[0] ?? null);

  const selected: VariantSummary | undefined = useMemo(
    () => bySimChoice.find((v) => v.modelVariant === activeColour) ?? bySimChoice[0] ?? bySims[0],
    [bySimChoice, bySims, activeColour],
  );

  const [gallery, setGallery] = useState(0);
  const image = device.images[gallery] ?? device.images[0];

  const inStock = (selected?.stockQuantity ?? 0) > 0;
  const askHref = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    `Hi M.tech, is the ${device.name}${
      selected
        ? ` (${variantOptionsLabel({ condition: selected.condition, storageLabel: selected.storageLabel, simType: selected.simType, modelVariant: selected.modelVariant })})`
        : ""
    } available?`,
  )}`;

  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 pb-40 md:pb-24 pt-28 sm:px-6 sm:pt-36">
      <Reveal>
        <Link
          to="/shop/$seriesSlug"
          params={{ seriesSlug: device.seriesSlug }}
          className="inline-flex min-h-11 items-center gap-1 text-xs font-bold tracking-[0.16em] text-muted-foreground uppercase transition-colors hover:text-ink"
        >
          <ChevronLeft className="size-3.5" /> {device.seriesName}
        </Link>
      </Reveal>

      <div className="mt-6 grid gap-12 lg:grid-cols-[1.05fr_0.95fr]">
        {/* GALLERY */}
        <div className="lg:sticky lg:top-28 lg:self-start">
          <div className="overflow-hidden rounded-[32px] border border-ink/10 bg-muted">
            {image ? (
              <img
                src={image.url}
                alt={image.alt ?? device.name}
                width={1024}
                height={1024}
                className={`aspect-square w-full ${imageFit(image.url, "p-8")}`}
              />
            ) : (
              <div className="aspect-square w-full" />
            )}
          </div>
          {device.images.length > 1 ? (
            <div className="mt-3 flex gap-3">
              {device.images.map((img, i) => (
                <button
                  key={img.url + i}
                  type="button"
                  onClick={() => setGallery(i)}
                  aria-label={`View image ${i + 1}`}
                  className={`size-16 overflow-hidden rounded-2xl border transition-colors ${
                    i === gallery ? "border-ink" : "border-ink/15"
                  }`}
                >
                  <img
                    src={img.url}
                    alt=""
                    loading="lazy"
                    className={`size-full ${imageFit(img.url, "p-1.5")}`}
                  />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* BUY PANEL */}
        <div>
          <Reveal>
            <h1 className="display-lg text-[clamp(2rem,5vw,3.5rem)] text-ink">{device.name}</h1>
            {device.description ? (
              <p className="mt-4 max-w-lg text-base text-muted-foreground">{device.description}</p>
            ) : null}
            {conditions.length === 1 ? (
              <p className="mt-4">
                <span className="sticker">{conditions[0] === "new" ? "Brand new" : "UK used"}</span>
              </p>
            ) : null}
            <p className="mt-6 text-4xl font-extrabold tracking-[-0.04em] text-ink">
              {selected ? formatCedi(selected.priceGhs) : "Ask us"}
            </p>
          </Reveal>

          <div className="mt-8 flex flex-col gap-6">
            {conditions.length > 1 ? (
              <div>
                <p className="t-secondary font-bold text-ink">New or UK used?</p>
                <p className="t-caption text-muted-foreground">
                  UK used phones are opened, tested and graded by us.
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {conditions.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCondition(c)}
                      aria-pressed={condition === c}
                      className={optionButton(condition === c)}
                    >
                      <span className="block font-bold">
                        {c === "new" ? "Brand new" : "UK used"}
                      </span>
                      <span className="block text-xs opacity-70">
                        {c === "new" ? "Sealed · 12-month warranty" : "Graded · 3-month cover"}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {storages.filter(Boolean).length > 0 ? (
              <div>
                <p className="t-secondary font-bold text-ink">How much storage?</p>
                <p className="t-caption text-muted-foreground">
                  Room for photos, apps and videos. More is dearer.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {storages.map((s) => (
                    <button
                      key={String(s)}
                      type="button"
                      onClick={() => setStorage(s)}
                      aria-pressed={activeStorage === s}
                      className={optionButton(activeStorage === s)}
                    >
                      <span className="font-bold">{s ?? "Standard"}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {sims.filter(Boolean).length > 0 ? (
              <div>
                <p className="t-secondary font-bold text-ink">Which SIM?</p>
                <p className="t-caption text-muted-foreground">
                  Physical SIM takes a normal SIM card. eSIM is digital: check your network supports
                  it.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {sims.map((s) => (
                    <button
                      key={String(s)}
                      type="button"
                      onClick={() => setSim(s)}
                      aria-pressed={activeSim === s}
                      className={optionButton(activeSim === s)}
                    >
                      <span className="font-bold">
                        {s === "esim"
                          ? "eSIM only"
                          : s === "physical"
                            ? "Physical SIM"
                            : "Standard"}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {colours.filter(Boolean).length > 0 ? (
              <div>
                <p className="t-secondary font-bold text-ink">Pick a colour</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {colours.map((c) => {
                    const soldOut = !bySimChoice.some(
                      (v) => v.modelVariant === c && v.stockQuantity > 0,
                    );
                    return (
                      <button
                        key={String(c)}
                        type="button"
                        onClick={() => setColour(c)}
                        aria-pressed={activeColour === c}
                        className={`${optionButton(activeColour === c)} flex items-center gap-2 ${
                          soldOut ? "opacity-60" : ""
                        }`}
                      >
                        {c && COLOUR_DOTS[c] ? (
                          <span
                            aria-hidden="true"
                            className="size-4 rounded-full border border-ink/20"
                            style={{ background: COLOUR_DOTS[c] }}
                          />
                        ) : null}
                        <span className="font-bold">{c ?? "Standard"}</span>
                        {soldOut ? (
                          <span className="text-xs font-normal opacity-70">sold out</span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            <div className="hidden items-center gap-3 md:flex">
              <Magnetic>
                {inStock ? (
                  <button
                    type="button"
                    onClick={() => selected && add(selected.id)}
                    className="min-h-12 rounded-full bg-primary px-8 py-4 text-sm font-bold tracking-[0.1em] text-ink uppercase transition-transform duration-300"
                  >
                    Add to bag
                  </button>
                ) : (
                  <a
                    href={askHref}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-12 items-center rounded-full bg-primary px-8 py-4 text-sm font-bold tracking-[0.1em] text-ink uppercase transition-transform duration-300"
                  >
                    {selected ? "Ask if it's in stock" : "Ask us for a price"}
                  </a>
                )}
              </Magnetic>
              <Link
                to="/trade-in"
                className="rounded-full border border-ink/15 px-6 py-4 text-sm font-bold tracking-[0.1em] text-ink uppercase transition-colors hover:border-ink"
              >
                Trade in first
              </Link>
            </div>

            {selected && inStock && selected.stockQuantity <= 3 ? (
              <p className="text-sm text-magenta">
                Only {selected.stockQuantity} left on the bench.
              </p>
            ) : null}

            <ul className="grid gap-3 border-t border-ink/10 pt-6 text-sm text-muted-foreground">
              <li className="flex items-center gap-3">
                <Truck className="size-4 text-ink" /> Delivery only — nationwide, 1–3 working days.
              </li>
              <li className="flex items-center gap-3">
                <Wrench className="size-4 text-ink" /> 42-point bench check on every used unit.
              </li>
              <li className="flex items-center gap-3">
                <ShieldCheck className="size-4 text-ink" /> Paystack-secured payment, receipt by
                email.
              </li>
            </ul>

            {device.specSheet.length ? (
              <div className="rounded-3xl border border-ink/10 bg-card p-6">
                <h2 className="eyebrow text-ink">The details</h2>
                <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                  {device.specSheet.map((s) => (
                    <div key={s.label}>
                      <dt className="text-xs tracking-[0.16em] text-muted-foreground uppercase">
                        {s.label}
                      </dt>
                      <dd className="text-sm font-semibold text-ink">{s.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ) : null}
          </div>
        </div>
      </div>
      <BuyBar
        price={selected ? formatCedi(selected.priceGhs) : "Ask us"}
        inStock={inStock}
        hasChoice={!!selected}
        onAdd={() => selected && add(selected.id)}
        askHref={askHref}
      />
    </div>
  );
}
