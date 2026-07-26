import { createFileRoute } from "@tanstack/react-router";
import { Reveal } from "@/components/motion/Reveal";
import { CountUp, Parallax } from "@/components/motion/Parallax";
import { MtechMark } from "@/components/brand/MtechMark";

export const Route = createFileRoute("/investors")({
  head: () => ({
    meta: [
      { title: "Investors — The M.tech Thesis | M.tech Electronics" },
      {
        name: "description",
        content:
          "Traction, unit economics and the growth thesis behind M.tech Electronics — a delivery-first retailer of new and UK used devices.",
      },
      { property: "og:title", content: "Investors — The M.tech Thesis" },
      {
        property: "og:description",
        content: "Traction, unit economics and the growth thesis behind M.tech Electronics.",
      },
    ],
  }),
  component: InvestorsPage,
});

const metrics = [
  { value: 6100, suffix: "+", label: "devices delivered to date" },
  { value: 38, suffix: "%", label: "repeat purchase rate" },
  { value: 22, suffix: "%", label: "blended gross margin" },
  { value: 3, suffix: " days", label: "median stock turn" },
];

const pillars = [
  {
    title: "Trust is the product",
    body: "Used-device retail in this market runs on rumour. We publish grades, battery health and real photos of the actual unit — and back it with a written cover.",
  },
  {
    title: "No shop, no rent",
    body: "Delivery-only means our cost base is a bench, a courier network and a camera. Capital goes into stock, not shelving.",
  },
  {
    title: "Content is the funnel",
    body: "TikTok and Instagram do our acquisition. Every grading video is inventory marketing with a near-zero CAC.",
  },
];

function InvestorsPage() {
  return (
    <>
      <section className="relative overflow-hidden bg-ink pb-24 pt-32 text-paper sm:pt-40">
        <Parallax speed={0.2} className="pointer-events-none absolute inset-0">
          <MtechMark className="ml-auto mr-6 h-[420px] w-auto text-paper/[0.05]" />
        </Parallax>
        <div className="relative mx-auto w-full max-w-[1400px] px-4 sm:px-6">
          <Reveal>
            <p className="eyebrow text-primary">Investors</p>
            <h1 className="display-lg mt-5 max-w-4xl text-[clamp(2.25rem,6vw,4.75rem)] text-paper">
              A trust layer for the second-hand device market.
            </h1>
            <p className="mt-6 max-w-xl text-lg text-paper/70">
              M.tech Electronics sells new and UK used devices with published grading, delivery-only
              logistics and a content engine that turns inspection into demand.
            </p>
          </Reveal>

          <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {metrics.map((metric, i) => (
              <Reveal key={metric.label} delay={i * 100}>
                <p className="display-lg text-[clamp(2.25rem,5vw,3.5rem)] text-primary">
                  <CountUp to={metric.value} suffix={metric.suffix} />
                </p>
                <p className="mt-2 text-sm text-paper/60">{metric.label}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-[1400px] px-4 py-24 sm:px-6">
        <Reveal>
          <h2 className="display-lg max-w-2xl text-[clamp(1.75rem,4vw,3rem)] text-ink">
            Why this works
          </h2>
        </Reveal>
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {pillars.map((pillar, i) => (
            <Reveal key={pillar.title} delay={i * 110} from="up">
              <article className="flex h-full flex-col rounded-[28px] border border-ink/10 bg-card p-7">
                <span className="text-xs font-bold tracking-[0.2em] text-muted-foreground">
                  0{i + 1}
                </span>
                <h3 className="mt-4 text-xl font-extrabold tracking-[-0.03em] text-ink">
                  {pillar.title}
                </h3>
                <p className="mt-3 text-sm text-muted-foreground">{pillar.body}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-[1400px] px-4 pb-24 sm:px-6">
        <Reveal from="scale">
          <div className="rounded-[36px] bg-primary p-10 text-ink sm:p-14">
            <h2 className="display-lg max-w-2xl text-[clamp(1.75rem,4vw,3rem)]">
              Want the deck and the numbers behind them?
            </h2>
            <p className="mt-4 max-w-lg text-base text-ink/70">
              We share a full data room with serious partners: cohort data, sourcing pipeline,
              logistics costs and the 24-month plan.
            </p>
            <a
              href="mailto:investors@mtechelectronics.com"
              className="mt-8 inline-block rounded-full bg-ink px-8 py-4 text-sm font-bold tracking-[0.12em] text-paper uppercase transition-transform duration-300 hover:scale-[1.03]"
            >
              investors@mtechelectronics.com
            </a>
          </div>
        </Reveal>
      </section>
    </>
  );
}