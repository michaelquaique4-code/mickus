import { createFileRoute, Link } from "@tanstack/react-router";
import { imageFit } from "@/lib/image-fit";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ArrowUpRight, Loader2 } from "lucide-react";
import { Reveal } from "@/components/motion/Reveal";
import { findProducts } from "@/lib/finder.functions";
import type { FinderResult } from "@/lib/finder-types";
import { formatCedi } from "@/lib/catalog-types";
import { useCart } from "@/lib/cart";
import { WHATSAPP_NUMBER } from "@/lib/paystack";

export const Route = createFileRoute("/finder")({
  validateSearch: (s: Record<string, unknown>): { q?: string } => ({
    q: typeof s.q === "string" && s.q.trim() ? s.q.slice(0, 600) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Help me choose — M.tech Electronics" },
      {
        name: "description",
        content:
          "Tell us your budget and what you need — we'll match you with the right phone, laptop or console from our stock.",
      },
      { property: "og:title", content: "Help me choose — M.tech Electronics" },
      {
        property: "og:description",
        content: "Describe what you need and get matched to devices we actually have in stock.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: FinderPage,
});

const examples = [
  "A phone with a great camera under GHS 8,000, UK used is fine",
  "iPhone 15 Pro Max 256GB",
  "Brand new iPhone around GHS 20,000",
  "Laptop for university, light, long battery",
  "AirPods Pro",
];

function FinderPage() {
  const find = useServerFn(findProducts);
  const { add } = useCart();
  const { q: fromHome } = Route.useSearch();
  const [need, setNeed] = useState(fromHome ?? "");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<FinderResult | null>(null);

  async function submit(text?: string) {
    const value = (text ?? need).trim();
    if (value.length < 4 || busy) return;
    setBusy(true);
    setResult(null);
    try {
      setResult(await find({ data: { need: value } }));
    } catch (e) {
      setResult({
        picks: [],
        summary: "",
        error:
          e instanceof Error && e.message.startsWith("Too many")
            ? e.message
            : "Couldn't get recommendations just now. Please try again.",
        source: "basic",
        note: null,
        understood: [],
      });
    } finally {
      setBusy(false);
    }
  }

  // A question typed on the home page arrives in the address: answer it straight away.
  const ranFor = useRef<string | null>(null);
  useEffect(() => {
    if (fromHome && ranFor.current !== fromHome) {
      ranFor.current = fromHome;
      setNeed(fromHome);
      void submit(fromHome);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromHome]);

  return (
    <div className="mx-auto w-full max-w-[1100px] px-4 pb-24 pt-32 sm:px-6 sm:pt-40">
      <Reveal>
        <p className="eyebrow text-muted-foreground">Help me choose</p>
        <h1 className="display-lg mt-4 max-w-3xl text-[clamp(2.25rem,6vw,4rem)] text-ink">
          Tell us what you need. We'll find it on the bench.
        </h1>
      </Reveal>

      <Reveal delay={100}>
        <form
          className="theme-fixed mt-10 rounded-[32px] border border-ink/10 bg-ink p-6 text-paper sm:p-8"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <textarea
            value={need}
            onChange={(e) => setNeed(e.target.value)}
            maxLength={600}
            rows={3}
            aria-label="What do you need?"
            placeholder="Budget, what you'll use it for, new or UK used…"
            className="w-full resize-none bg-transparent text-lg text-paper outline-none placeholder:text-paper/40"
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                void submit();
              }
            }}
          />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {examples.map((x) => (
                <button
                  key={x}
                  type="button"
                  onClick={() => setNeed(x)}
                  className="rounded-full border border-paper/20 px-3 py-2.5 text-xs text-paper/70 hover:border-primary hover:text-primary"
                >
                  {x}
                </button>
              ))}
            </div>
            <button
              type="submit"
              disabled={busy || need.trim().length < 4}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-bold tracking-[0.1em] text-ink uppercase disabled:opacity-40"
            >
              {busy ? <Loader2 className="size-4 animate-spin" /> : null}
              {busy ? "Matching…" : "Find my match"}
            </button>
          </div>
        </form>
      </Reveal>

      {result ? (
        <div className="mt-10">
          {result.error ? (
            <p
              role="alert"
              className="rounded-2xl border border-ink/10 bg-card p-5 text-sm text-ink"
            >
              {result.error}{" "}
              <a
                href={`https://wa.me/${WHATSAPP_NUMBER}`}
                target="_blank"
                rel="noreferrer"
                className="font-semibold underline"
              >
                WhatsApp us
              </a>
            </p>
          ) : (
            <>
              {result.understood.length ? (
                <ul aria-label="What we understood" className="mb-4 flex flex-wrap gap-2">
                  {result.understood.map((u) => (
                    <li
                      key={u}
                      className="rounded-full bg-muted px-3 py-1.5 text-xs font-semibold text-ink"
                    >
                      {u}
                    </li>
                  ))}
                </ul>
              ) : null}
              {result.summary ? <p className="text-lg text-ink">{result.summary}</p> : null}
              {result.note ? (
                <p className="mt-1 text-xs text-muted-foreground">{result.note}</p>
              ) : null}
              {result.picks.length === 0 ? (
                <p className="mt-4 text-sm text-muted-foreground">
                  Nothing in stock matches that right now.{" "}
                  <Link to="/shop" className="font-semibold text-ink underline">
                    Browse the shop
                  </Link>{" "}
                  or{" "}
                  <a
                    href={`https://wa.me/${WHATSAPP_NUMBER}`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-ink underline"
                  >
                    ask us on WhatsApp
                  </a>
                  .
                </p>
              ) : null}
              <div className="mt-6 grid gap-5 md:grid-cols-3">
                {result.picks.map((p, i) => (
                  <Reveal key={p.variantId} delay={i * 90}>
                    <article className="flex h-full flex-col overflow-hidden rounded-3xl border border-ink/10 bg-card">
                      {p.imageUrl ? (
                        <img
                          src={p.imageUrl}
                          alt={p.deviceName}
                          loading="lazy"
                          width={1024}
                          height={1024}
                          className={`aspect-square w-full bg-muted ${imageFit(p.imageUrl, "p-6")}`}
                        />
                      ) : null}
                      <div className="flex flex-1 flex-col p-5">
                        <span className="flex flex-wrap gap-2">
                          <span className="sticker self-start">
                            {p.condition === "used" ? "UK used" : "New"}
                          </span>
                          {p.inStock ? null : (
                            <span className="sticker self-start">Ask if available</span>
                          )}
                        </span>
                        <h2 className="mt-3 text-lg font-extrabold tracking-[-0.03em] text-ink">
                          {p.deviceName}
                        </h2>
                        <p className="text-xs text-muted-foreground">{p.storage}</p>
                        <p className="mt-3 flex-1 text-sm text-ink/80">{p.reason}</p>
                        <p className="mt-4 text-lg font-extrabold text-ink">
                          {formatCedi(p.priceGhs)}
                        </p>
                        <div className="mt-4 flex gap-2">
                          {p.inStock ? (
                            <button
                              type="button"
                              onClick={() => {
                                add(p.variantId);
                              }}
                              className="flex-1 rounded-full bg-ink py-3 text-xs font-bold tracking-[0.12em] text-paper uppercase"
                            >
                              Add to bag
                            </button>
                          ) : (
                            <a
                              href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
                                `Hi M.tech, is the ${p.deviceName}${p.storage ? ` (${p.storage})` : ""} ${p.condition === "used" ? "UK used" : "brand new"} available?`,
                              )}`}
                              target="_blank"
                              rel="noreferrer"
                              className="flex-1 rounded-full bg-primary py-3 text-center text-xs font-bold tracking-[0.12em] text-ink uppercase"
                            >
                              Ask on WhatsApp
                            </a>
                          )}
                          <Link
                            to="/shop/$seriesSlug/$deviceSlug"
                            params={{ seriesSlug: p.seriesSlug, deviceSlug: p.deviceSlug }}
                            className="grid size-11 place-items-center rounded-full border border-ink/15 text-ink hover:border-ink"
                            aria-label={`View ${p.deviceName}`}
                          >
                            <ArrowUpRight className="size-4" />
                          </Link>
                        </div>
                      </div>
                    </article>
                  </Reveal>
                ))}
              </div>
              <p className="mt-10 text-sm text-muted-foreground">
                Not quite right?{" "}
                <a
                  href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
                    `Hi M.tech, I used Help me choose. I'm looking for: ${need.trim()}`,
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-ink underline decoration-primary decoration-2 underline-offset-4"
                >
                  Tell us on WhatsApp
                </a>{" "}
                and we'll find it for you.
              </p>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
