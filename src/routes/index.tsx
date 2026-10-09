import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowUpRight, BadgeCheck, CreditCard, Search, ShieldCheck, Truck } from "lucide-react";
import { MtechBag, MtechMark } from "@/components/brand/MtechMark";
import { Reveal, RevealWords } from "@/components/motion/Reveal";
import { CountUp, Magnetic, Parallax } from "@/components/motion/Parallax";
import { DeviceCard } from "@/components/site/CatalogCards";
import { SocialEmbed, socialPosts } from "@/components/site/SocialEmbeds";
import { getDeviceIndex } from "@/lib/catalog.functions";
import { formatCedi } from "@/lib/catalog-types";
import { INSTAGRAM_HANDLE, INSTAGRAM_URL, TIKTOK_HANDLE, TIKTOK_URL } from "@/lib/paystack";
import { SHOP_TYPES, typeOfSeries, type DeviceIndexItem, type ShopType } from "@/lib/shop-types";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "M.tech Electronics — New & UK Used Tech, Delivered" },
      {
        name: "description",
        content:
          "Phones, laptops, watches and earbuds. Brand new or UK used, checked one by one and delivered across Ghana.",
      },
      { property: "og:title", content: "M.tech Electronics — New & UK Used Tech, Delivered" },
      {
        property: "og:description",
        content: "Checked one by one, delivered across Ghana. No shop, no queue.",
      },
    ],
  }),
  loader: () => getDeviceIndex(),
  // A failed catalogue fetch must not blank the home page: show everything except the live stock row.
  errorComponent: () => <Home index={[]} />,
  component: HomePage,
});

function HomePage() {
  return <Home index={Route.useLoaderData()} />;
}

const EXAMPLES = [
  "A phone with a great camera under GH₵8,000",
  "UK used iPhone around GH₵5,000",
  "Laptop for university",
];

// One official Apple image per type, from the catalogue folder.
const TYPE_IMAGE: Partial<Record<ShopType, string>> = {
  iphone: "/catalogue/apple/iphone-18-pro.webp",
  watch: "/catalogue/apple/apple-watch-series-11.webp",
  ipad: "/catalogue/apple/ipad-air-13-inch-m3.webp",
  mac: "/catalogue/apple/macbook-air-13-inch-m4.webp",
  airpods: "/catalogue/apple/airpods-pro-3.webp",
};

const TRUST = [
  { icon: BadgeCheck, title: "Checked one by one", text: "Every used phone passes 42 tests." },
  { icon: Truck, title: "Delivered in 1–3 days", text: "Anywhere in Ghana, GH₵60 flat." },
  { icon: CreditCard, title: "Pay safely", text: "Card or mobile money with Paystack." },
  { icon: ShieldCheck, title: "Covered", text: "3 months on UK used, 12 on new." },
];

function Home({ index }: { index: DeviceIndexItem[] }) {
  const navigate = useNavigate();
  const [need, setNeed] = useState("");
  const inStock = index.filter((d) => d.inStock).slice(0, 8);

  const fromPrice = (type: ShopType) => {
    const prices = index
      .filter((d) => typeOfSeries(d.seriesSlug) === type && d.fromPriceGhs !== null)
      .map((d) => d.fromPriceGhs as number);
    return prices.length ? Math.min(...prices) : null;
  };

  const find = (text: string) => {
    const q = text.trim();
    if (q.length >= 4) navigate({ to: "/finder", search: { q } });
  };

  return (
    <>
      {/* HERO: one question, one button */}
      <section className="theme-fixed relative overflow-hidden bg-ink pt-32 pb-16 text-paper sm:pt-44 sm:pb-24">
        <Parallax
          speed={0.18}
          className="pointer-events-none absolute top-10 -right-24 h-[520px] w-[520px]"
        >
          <div aria-hidden="true" className="size-full rounded-full bg-primary/20 blur-[120px]" />
        </Parallax>
        <MtechMark
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[-60px] -left-10 h-[420px] w-auto text-paper/[0.04]"
        />

        <div className="relative mx-auto grid w-full max-w-[1400px] gap-12 px-4 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div>
            <Reveal delay={60}>
              <p className="t-caption font-bold tracking-[0.18em] text-primary uppercase">
                M.tech Electronics · Delivered across Ghana
              </p>
            </Reveal>

            <h1 className="t-display mt-5 text-[clamp(2.75rem,9vw,6.5rem)] leading-[0.92] font-extrabold tracking-[-0.045em] uppercase">
              <RevealWords text="Good tech," />
              <br />
              <span className="text-primary">
                <RevealWords text="no gamble." />
              </span>
            </h1>

            <Reveal delay={220} className="mt-6 max-w-xl">
              <p className="t-body text-paper/75 sm:text-lg">
                Brand new and UK used phones, laptops and more. We test every one on our bench
                before it reaches your door.
              </p>
            </Reveal>

            <Reveal delay={320} className="mt-8 max-w-xl">
              <form
                role="search"
                onSubmit={(e) => {
                  e.preventDefault();
                  find(need);
                }}
              >
                <label
                  htmlFor="home-need"
                  className="t-secondary mb-2 block font-semibold text-paper"
                >
                  What do you need?
                </label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <div className="relative flex-1">
                    <Search
                      className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 text-paper/50"
                      aria-hidden="true"
                    />
                    <input
                      id="home-need"
                      value={need}
                      onChange={(e) => setNeed(e.target.value)}
                      placeholder="e.g. UK used iPhone under GH₵8,000"
                      autoComplete="off"
                      enterKeyHint="search"
                      maxLength={200}
                      className="min-h-14 w-full rounded-full border border-paper/25 bg-paper/10 pr-5 pl-13 text-paper outline-none transition-colors placeholder:text-paper/50 focus:border-primary focus-visible:ring-2 focus-visible:ring-primary"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={need.trim().length < 4}
                    className="t-secondary min-h-14 rounded-full bg-primary px-7 font-bold tracking-[0.04em] text-ink transition-transform active:scale-[0.97] disabled:opacity-50"
                  >
                    Find my phone
                  </button>
                </div>
              </form>
              <ul className="mt-3 flex flex-wrap gap-2" aria-label="Examples">
                {EXAMPLES.map((x) => (
                  <li key={x}>
                    <button
                      type="button"
                      onClick={() => {
                        setNeed(x);
                        find(x);
                      }}
                      className="t-caption min-h-11 rounded-full border border-paper/20 px-3.5 text-paper/80 transition-colors hover:border-primary hover:text-primary"
                    >
                      {x}
                    </button>
                  </li>
                ))}
              </ul>
              <p className="t-secondary mt-4 text-paper/70">
                Or{" "}
                <Link
                  to="/shop"
                  className="font-semibold text-primary underline underline-offset-4 decoration-2"
                >
                  browse the whole shop
                </Link>
                .
              </p>
            </Reveal>
          </div>

          <Parallax speed={0.1} className="relative">
            <div className="relative mx-auto aspect-[4/3] w-full max-w-[560px]">
              <img
                src="/catalogue/apple/iphone-18-pro.webp"
                alt="The new iPhone 18 Pro in its four colours"
                width={960}
                height={700}
                fetchPriority="high"
                className="size-full object-contain drop-shadow-[0_30px_60px_rgba(0,0,0,0.45)]"
              />
            </div>
            <p className="t-caption mt-2 text-center text-paper/60">
              New this season: iPhone 18 Pro
            </p>
          </Parallax>
        </div>
      </section>

      {/* TRUST: four calm promises */}
      <section aria-label="Why shop with us" className="border-b border-ink/10">
        <ul className="mx-auto grid w-full max-w-[1400px] grid-cols-2 gap-x-4 gap-y-6 px-4 py-8 sm:px-6 lg:grid-cols-4">
          {TRUST.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-ink">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span>
                <span className="t-secondary block font-bold text-ink">{title}</span>
                <span className="t-caption block text-muted-foreground">{text}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* SHOP BY TYPE */}
      <section className="mx-auto w-full max-w-[1400px] px-4 py-16 sm:px-6 sm:py-20">
        <Reveal>
          <h2 className="t-heading text-ink">Shop by type</h2>
          <p className="t-body mt-2 text-muted-foreground">Tap what you're after.</p>
        </Reveal>
        <ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-5">
          {SHOP_TYPES.filter((t) => TYPE_IMAGE[t.value]).map((t, i) => {
            const from = fromPrice(t.value);
            return (
              <Reveal as="li" key={t.value} delay={i * 60} from="scale" className="list-none">
                <Link
                  to="/shop"
                  search={{ type: t.value }}
                  className="group flex h-full flex-col overflow-hidden rounded-3xl border border-ink/10 bg-card transition-shadow hover:shadow-[var(--shadow-2)] active:scale-[0.98]"
                >
                  <span className="relative block aspect-[4/3] bg-muted">
                    <img
                      src={TYPE_IMAGE[t.value]}
                      alt=""
                      loading="lazy"
                      width={480}
                      height={360}
                      className="size-full object-contain p-4 transition-transform [transition-duration:var(--motion-slow)] group-hover:scale-105"
                    />
                  </span>
                  <span className="p-4">
                    <span className="t-sub block text-ink">{t.label}</span>
                    <span className="t-caption block text-muted-foreground">
                      {from !== null ? `from ${formatCedi(from)}` : t.blurb}
                    </span>
                  </span>
                </Link>
              </Reveal>
            );
          })}
        </ul>
      </section>

      {/* IN STOCK NOW */}
      {inStock.length > 0 ? (
        <section className="mx-auto w-full max-w-[1400px] px-4 pb-16 sm:px-6 sm:pb-20">
          <Reveal className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="t-heading text-ink">In stock now</h2>
              <p className="t-body mt-2 text-muted-foreground">Ready to ship today.</p>
            </div>
            <Link
              to="/shop"
              search={{ stock: true }}
              className="t-secondary inline-flex min-h-11 items-center font-semibold text-ink underline decoration-primary decoration-2 underline-offset-8"
            >
              See everything in stock
            </Link>
          </Reveal>
          <ul className="-mx-4 mt-8 flex snap-x gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:snap-none sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
            {inStock.map((d) => (
              <li key={d.id} className="w-[72%] shrink-0 snap-start sm:w-auto">
                <DeviceCard
                  seriesSlug={d.seriesSlug}
                  inStock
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
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* NEW OR UK USED */}
      <section className="mx-auto w-full max-w-[1400px] px-4 pb-16 sm:px-6 sm:pb-20">
        <Reveal>
          <h2 className="t-heading max-w-2xl text-ink">New, or UK used and honestly graded?</h2>
        </Reveal>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {[
            {
              title: "Brand new",
              body: "Sealed in the box, full kit, 12-month warranty.",
              tone: "bg-primary text-ink",
            },
            {
              title: "UK used",
              body: "Phones from the UK that we open and test across 42 points. Battery health is written down and you get 3 months of cover.",
              tone: "theme-fixed bg-ink text-paper",
            },
          ].map((card, i) => (
            <Reveal key={card.title} delay={i * 100} from={i === 0 ? "left" : "right"}>
              <Link
                to="/shop"
                className={`group relative flex h-full min-h-56 flex-col justify-between overflow-hidden rounded-[32px] p-7 transition-transform active:scale-[0.99] sm:p-9 ${card.tone}`}
              >
                <div>
                  <h3 className="t-heading">{card.title}</h3>
                  <p className="t-body mt-3 max-w-sm opacity-80">{card.body}</p>
                </div>
                <span className="t-secondary mt-10 inline-flex min-h-11 items-center gap-2 font-bold tracking-[0.12em] uppercase">
                  Browse
                  <ArrowUpRight className="size-4 transition-transform [transition-duration:var(--motion-slow)] group-hover:-translate-y-1 group-hover:translate-x-1" />
                </span>
                <MtechBag className="pointer-events-none absolute -right-4 -bottom-6 h-40 w-auto opacity-10" />
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* TRADE IN */}
      <section className="mx-auto w-full max-w-[1400px] px-4 pb-16 sm:px-6 sm:pb-20">
        <Reveal>
          <div className="relative overflow-hidden rounded-[32px] bg-primary p-7 text-ink sm:p-12">
            <div className="relative grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:items-end">
              <div>
                <p className="eyebrow text-ink/80">Trade in</p>
                <h2 className="t-heading mt-3 max-w-xl">Turn your old phone into your next one.</h2>
                <p className="t-body mt-4 max-w-md text-ink/80">
                  Tell us what you have and we'll show you what it's worth in cedis. Take cash,
                  store credit, or knock it off the price of an upgrade.
                </p>
                <Magnetic>
                  <Link
                    to="/trade-in"
                    className="t-secondary mt-6 inline-flex min-h-12 items-center gap-2 rounded-full bg-ink px-7 font-bold text-paper transition-transform active:scale-[0.97]"
                  >
                    See what mine is worth
                    <ArrowUpRight className="size-4" />
                  </Link>
                </Magnetic>
              </div>
              <ol className="grid gap-3">
                {[
                  {
                    n: "1",
                    t: "Pick your phone",
                    b: "Choose the model and answer a few honest questions.",
                  },
                  { n: "2", t: "See the value", b: "We show the price in cedis straight away." },
                  { n: "3", t: "We collect it", b: "Quick check, then cash or credit." },
                ].map((s, i) => (
                  <Reveal as="li" key={s.n} delay={i * 100} from="right" className="list-none">
                    <div className="flex items-start gap-4 rounded-3xl bg-ink/10 px-5 py-4">
                      <span className="t-sub w-5 text-ink/75">{s.n}</span>
                      <div>
                        <p className="t-body font-extrabold">{s.t}</p>
                        <p className="t-secondary mt-0.5 text-ink/80">{s.b}</p>
                      </div>
                    </div>
                  </Reveal>
                ))}
              </ol>
            </div>
          </div>
        </Reveal>
      </section>

      {/* NUMBERS */}
      <section className="theme-fixed relative overflow-hidden bg-ink py-16 text-paper sm:py-24">
        <Parallax speed={0.25} className="pointer-events-none absolute inset-0">
          <div className="mx-auto h-full w-full max-w-[1400px] px-6">
            <MtechBag className="ml-auto h-[380px] w-auto text-paper/[0.05]" />
          </div>
        </Parallax>
        <div className="relative mx-auto grid w-full max-w-[1400px] gap-10 px-4 sm:px-6 md:grid-cols-3">
          {[
            { value: 42, suffix: "", label: "checks on every used device" },
            { value: 6100, suffix: "+", label: "devices delivered" },
            { value: 98, suffix: "%", label: "of customers buy again" },
          ].map((stat, i) => (
            <Reveal key={stat.label} delay={i * 100}>
              <p className="t-display text-[clamp(3rem,8vw,6rem)] leading-none text-primary">
                <CountUp to={stat.value} suffix={stat.suffix} />
              </p>
              <p className="t-secondary mt-3 max-w-[16rem] text-paper/75">{stat.label}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* FOLLOW */}
      <section className="mx-auto w-full max-w-[1400px] px-4 py-16 sm:px-6 sm:py-20">
        <Reveal>
          <p className="eyebrow text-muted-foreground">Straight from the bench</p>
          <h2 className="t-heading mt-2 text-ink">On TikTok &amp; Instagram</h2>
        </Reveal>

        {socialPosts.length > 0 ? (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {socialPosts.slice(0, 4).map((post, i) => (
              <Reveal key={post.url} delay={i * 90}>
                <div className="overflow-hidden rounded-3xl border border-ink/10 bg-card p-3">
                  <SocialEmbed post={post} />
                  <p className="t-secondary px-1 py-3 text-muted-foreground">{post.caption}</p>
                </div>
              </Reveal>
            ))}
          </div>
        ) : (
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {[
              {
                name: "TikTok",
                handle: `@${TIKTOK_HANDLE}`,
                url: TIKTOK_URL,
                body: "Unboxings, grading tests and delivery runs, on video.",
                tone: "theme-fixed bg-ink text-paper",
              },
              {
                name: "Instagram",
                handle: `@${INSTAGRAM_HANDLE}`,
                url: INSTAGRAM_URL,
                body: "Real photos of the exact units we have in right now.",
                tone: "bg-primary text-ink",
              },
            ].map((card, i) => (
              <Reveal key={card.name} delay={i * 100}>
                <a
                  href={card.url}
                  target="_blank"
                  rel="noreferrer"
                  className={`group flex min-h-48 flex-col justify-between rounded-[32px] p-7 transition-transform active:scale-[0.99] sm:p-8 ${card.tone}`}
                >
                  <div>
                    <p className="eyebrow opacity-75">{card.name}</p>
                    <p className="t-heading mt-3">{card.handle}</p>
                    <p className="t-body mt-3 max-w-sm opacity-80">{card.body}</p>
                  </div>
                  <span className="t-secondary mt-8 inline-flex min-h-11 items-center gap-2 font-bold tracking-[0.12em] uppercase">
                    Follow
                    <ArrowUpRight className="size-4 transition-transform [transition-duration:var(--motion-slow)] group-hover:-translate-y-1 group-hover:translate-x-1" />
                  </span>
                </a>
              </Reveal>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
