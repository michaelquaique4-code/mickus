import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { MtechBag, MtechMark } from "@/components/brand/MtechMark";
import { Reveal, RevealWords } from "@/components/motion/Reveal";
import { CountUp, Magnetic, Parallax } from "@/components/motion/Parallax";
import { Marquee } from "@/components/site/Marquee";
import { SeriesCard } from "@/components/site/CatalogCards";
import { SocialEmbed, socialPosts } from "@/components/site/SocialEmbeds";
import { getSeriesList } from "@/lib/catalog.functions";
import { INSTAGRAM_HANDLE, INSTAGRAM_URL, TIKTOK_HANDLE, TIKTOK_URL } from "@/lib/paystack";

import heroPhone from "@/assets/product-phone-pro.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "M.tech Electronics — New & UK Used Tech, Delivered" },
      {
        name: "description",
        content:
          "Phones, laptops, audio and wearables. Brand new or UK used, bench-checked across 42 points and delivered nationwide.",
      },
      { property: "og:title", content: "M.tech Electronics — New & UK Used Tech, Delivered" },
      {
        property: "og:description",
        content: "Bench-checked new and UK used tech, delivered nationwide. No shop, no queue.",
      },
    ],
  }),
  loader: () => getSeriesList(),
  // A failed catalog fetch must not blank the whole home page, so degrade to an empty "on the bench" list.
  errorComponent: () => <Index series={[]} />,
  component: HomePage,
});

function HomePage() {
  return <Index series={Route.useLoaderData()} />;
}

function Index({ series }: { series: Awaited<ReturnType<typeof getSeriesList>> }) {
  const featured = series.slice(0, 6);

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden bg-ink pb-24 pt-36 text-paper sm:pt-44">
        <Parallax
          speed={0.18}
          className="pointer-events-none absolute -right-24 top-10 h-[520px] w-[520px]"
        >
          <div aria-hidden="true" className="size-full rounded-full bg-primary/20 blur-[120px]" />
        </Parallax>
        <MtechMark
          aria-hidden="true"
          className="pointer-events-none absolute -left-10 bottom-[-60px] h-[420px] w-auto text-paper/[0.04]"
        />

        <div className="relative mx-auto grid w-full max-w-[1400px] gap-12 px-4 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
          <div>
            <Reveal className="flex items-center gap-3" delay={80}>
              <span className="sticker">Mickus Tech Electronics</span>
              <span className="text-xs tracking-[0.2em] text-paper/60 uppercase">
                Delivery only · Nationwide
              </span>
            </Reveal>

            <h1 className="display-xl mt-8 text-[clamp(3rem,10vw,8.5rem)] text-paper">
              <RevealWords text="Good tech," />
              <br />
              <span className="text-primary">
                <RevealWords text="no gamble." />
              </span>
            </h1>

            <Reveal delay={260} className="mt-8 max-w-lg">
              <p className="text-lg text-paper/70">
                Brand new and UK used devices, opened and tested on our bench before they ever reach
                your door. You see the real unit. You get the real story.
              </p>
            </Reveal>

            <Reveal delay={360} className="mt-10 flex flex-wrap items-center gap-3">
              <Magnetic>
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-2 rounded-full bg-primary px-7 py-4 text-sm font-bold tracking-[0.1em] text-ink uppercase"
                >
                  Shop the bench
                  <ArrowUpRight className="size-4" />
                </Link>
              </Magnetic>
              <a
                href={TIKTOK_URL}
                target="_blank"
                rel="noreferrer"
                className="rounded-full border border-paper/25 px-7 py-4 text-sm font-bold tracking-[0.1em] text-paper uppercase transition-colors hover:border-primary hover:text-primary"
              >
                Watch the feed
              </a>
            </Reveal>
          </div>

          <Parallax speed={0.12} className="relative">
            <div className="relative aspect-[4/5] overflow-hidden rounded-[36px] border border-paper/10">
              <img
                src={heroPhone}
                alt="Flagship phone photographed on the M.tech bench"
                width={1024}
                height={1024}
                className="size-full object-cover"
              />
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between rounded-2xl bg-ink/80 px-4 py-3 backdrop-blur-md">
                <span className="text-xs tracking-[0.16em] text-paper/70 uppercase">
                  Unit #0042 · graded A
                </span>
                <MtechBag className="size-5 text-primary" />
              </div>
            </div>
          </Parallax>
        </div>
      </section>

      <Marquee />

      {/* TWO WAYS TO BUY */}
      <section className="mx-auto w-full max-w-[1400px] px-4 py-24 sm:px-6">
        <Reveal>
          <p className="eyebrow text-muted-foreground">Two ways to buy</p>
          <h2 className="display-lg mt-4 max-w-2xl text-[clamp(2rem,5vw,3.75rem)] text-ink">
            Sealed and untouched, or UK used and honestly graded.
          </h2>
        </Reveal>

        <div className="mt-12 grid gap-5 md:grid-cols-2">
          {[
            {
              title: "Brand new",
              body: "Sealed boxes, full kit, 12-month warranty. Nothing opened except to confirm the seal is real.",
              to: "/shop",
              tone: "bg-primary text-ink",
            },
            {
              title: "UK used",
              body: "Grade A and A- units, 42 checkpoints, battery health disclosed, 3-month M.tech cover. The grade you're told is the grade you get.",
              to: "/shop",
              tone: "bg-ink text-paper",
            },
          ].map((card, i) => (
            <Reveal key={card.title} delay={i * 120} from={i === 0 ? "left" : "right"}>
              <Link
                to={card.to}
                className={`group relative flex h-full flex-col justify-between overflow-hidden rounded-[32px] p-8 sm:p-10 ${card.tone}`}
              >
                <div>
                  <h3 className="text-3xl font-extrabold tracking-[-0.04em]">{card.title}</h3>
                  <p className="mt-4 max-w-sm text-base opacity-80">{card.body}</p>
                </div>
                <span className="mt-14 inline-flex items-center gap-2 text-xs font-bold tracking-[0.18em] uppercase">
                  Browse
                  <ArrowUpRight className="size-4 transition-transform duration-500 group-hover:translate-x-1 group-hover:-translate-y-1" />
                </span>
                <MtechBag className="pointer-events-none absolute -bottom-6 -right-4 h-40 w-auto opacity-10 transition-transform duration-700 group-hover:-translate-y-3" />
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* TRADE-IN */}
      <section className="mx-auto w-full max-w-[1400px] px-4 pb-24 sm:px-6">
        <Reveal>
          <div className="relative overflow-hidden rounded-[36px] bg-primary p-8 text-ink sm:p-12">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-20 size-[320px] rounded-full bg-ink/10 blur-2xl"
            />
            <div className="relative grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:items-end">
              <div>
                <p className="eyebrow text-ink/80">Trade-in</p>
                <h2 className="display-lg mt-4 max-w-xl text-[clamp(2rem,5vw,3.5rem)]">
                  Turn your old phone into your next one.
                </h2>
                <p className="mt-5 max-w-md text-base text-ink/75">
                  Tell us what you've got, we'll tell you what it's worth — in cedis and dollars.
                  Cash, store credit, or straight off the price of an upgrade.
                </p>
                <Magnetic>
                  <Link
                    to="/trade-in"
                    className="mt-8 inline-flex items-center gap-2 rounded-full bg-ink px-7 py-3.5 text-sm font-bold text-paper transition-transform duration-300"
                  >
                    Get my estimate
                    <ArrowUpRight className="size-4" />
                  </Link>
                </Magnetic>
              </div>

              <ol className="grid gap-3">
                {[
                  { n: "01", t: "Tell us about it", b: "Model, storage, a few honest questions." },
                  { n: "02", t: "See your range", b: "Live value in GHS and USD, no black box." },
                  { n: "03", t: "We collect it", b: "Quick check, same-day payout or credit." },
                ].map((s, i) => (
                  <Reveal as="li" key={s.n} delay={i * 110} from="right" className="list-none">
                    <div className="flex items-start gap-4 rounded-3xl bg-ink/8 px-5 py-4 backdrop-blur-sm">
                      <span className="text-sm font-extrabold tracking-[-0.02em] text-ink/75">
                        {s.n}
                      </span>
                      <div>
                        <p className="text-base font-extrabold tracking-[-0.03em]">{s.t}</p>
                        <p className="mt-1 text-sm text-ink/70">{s.b}</p>
                      </div>
                    </div>
                  </Reveal>
                ))}
              </ol>
            </div>
          </div>
        </Reveal>
      </section>

      {/* FEATURED */}
      <section className="mx-auto w-full max-w-[1400px] px-4 pb-24 sm:px-6">
        <Reveal className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="display-lg text-[clamp(1.75rem,4vw,3rem)] text-ink">On the bench now</h2>
          <Link
            to="/shop"
            className="inline-flex min-h-11 items-center text-sm font-semibold text-ink underline decoration-primary decoration-2 underline-offset-8"
          >
            See everything
          </Link>
        </Reveal>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((series, i) => (
            <Reveal key={series.id} delay={i * 90} from="scale">
              <SeriesCard series={series} />
            </Reveal>
          ))}
        </div>

        {featured.length === 0 ? (
          <p className="mt-10 text-muted-foreground">
            The bench is being restocked.{" "}
            <Link to="/contact" className="underline">
              Ask us
            </Link>{" "}
            what's coming in.
          </p>
        ) : null}
      </section>

      {/* NUMBERS */}
      <section className="relative overflow-hidden bg-ink py-24 text-paper">
        <Parallax speed={0.25} className="pointer-events-none absolute inset-0">
          <div className="mx-auto h-full w-full max-w-[1400px] px-6">
            <MtechBag className="ml-auto h-[380px] w-auto text-paper/[0.05]" />
          </div>
        </Parallax>
        <div className="relative mx-auto grid w-full max-w-[1400px] gap-10 px-4 sm:px-6 md:grid-cols-3">
          {[
            { value: 42, suffix: "", label: "checkpoints per used device" },
            { value: 6100, suffix: "+", label: "devices delivered" },
            { value: 98, suffix: "%", label: "customers who buy again" },
          ].map((stat, i) => (
            <Reveal key={stat.label} delay={i * 120}>
              <p className="display-xl text-[clamp(3rem,8vw,6rem)] text-primary">
                <CountUp to={stat.value} suffix={stat.suffix} />
              </p>
              <p className="mt-3 max-w-[16rem] text-sm text-paper/60">{stat.label}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* FEED */}
      <section className="mx-auto w-full max-w-[1400px] px-4 py-24 sm:px-6">
        <Reveal className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow text-muted-foreground">Straight from the bench</p>
            <h2 className="display-lg mt-3 text-[clamp(1.75rem,4vw,3rem)] text-ink">
              On TikTok &amp; Instagram
            </h2>
          </div>
          <div className="flex gap-4 text-sm font-semibold text-ink">
            <a
              href={TIKTOK_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center underline decoration-primary decoration-2 underline-offset-8"
            >
              TikTok
            </a>
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center underline decoration-primary decoration-2 underline-offset-8"
            >
              Instagram
            </a>
          </div>
        </Reveal>

        {socialPosts.length > 0 ? (
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {socialPosts.slice(0, 4).map((post, i) => (
              <Reveal
                key={post.url}
                delay={i * 90}
                className={i % 2 === 1 ? "lg:translate-y-8" : undefined}
              >
                <div className="overflow-hidden rounded-[28px] border border-ink/10 bg-card p-3">
                  <SocialEmbed post={post} />
                  <p className="px-1 py-3 text-sm text-muted-foreground">{post.caption}</p>
                </div>
              </Reveal>
            ))}
          </div>
        ) : (
          <div className="mt-10 grid gap-5 sm:grid-cols-2">
            {[
              {
                name: "TikTok",
                handle: `@${TIKTOK_HANDLE}`,
                url: TIKTOK_URL,
                body: "Unboxings, grading tests and delivery runs — the bench, on video.",
                tone: "bg-ink text-paper",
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
                  className={`group flex min-h-48 flex-col justify-between rounded-[32px] p-8 ${card.tone}`}
                >
                  <div>
                    <p className="eyebrow opacity-70">{card.name}</p>
                    <p className="mt-3 text-3xl font-extrabold tracking-[-0.04em]">{card.handle}</p>
                    <p className="mt-3 max-w-sm text-base opacity-80">{card.body}</p>
                  </div>
                  <span className="mt-8 inline-flex items-center gap-2 text-xs font-bold tracking-[0.18em] uppercase">
                    Follow
                    <ArrowUpRight className="size-4 transition-transform duration-500 group-hover:-translate-y-1 group-hover:translate-x-1" />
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
