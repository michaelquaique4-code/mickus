import { createFileRoute } from "@tanstack/react-router";
import { Reveal } from "@/components/motion/Reveal";
import { Parallax } from "@/components/motion/Parallax";
import { MtechBag } from "@/components/brand/MtechMark";
import bench from "@/assets/product-laptop-air.jpg";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — The 42-Point Bench | M.tech Electronics" },
      {
        name: "description",
        content:
          "How M.tech Electronics grades, tests and delivers new and UK used devices — the bench process, the cover, and why we have no shop.",
      },
      { property: "og:title", content: "About — The 42-Point Bench" },
      {
        property: "og:description",
        content: "The bench process behind every M.tech device, and why we deliver only.",
      },
    ],
  }),
  component: AboutPage,
});

const steps = [
  { title: "Source", body: "UK stock and authorised new supply, bought in small honest batches." },
  { title: "Open", body: "Every used unit is opened and diagnosed across 42 checkpoints." },
  { title: "Grade", body: "A or A-. Battery health, cosmetics and port function written down." },
  { title: "Photograph", body: "The exact unit is shot before dispatch — no stock photos." },
  { title: "Deliver", body: "Padded M.tech packaging, nationwide, 1–3 working days." },
];

function AboutPage() {
  return (
    <>
      <section className="mx-auto w-full max-w-[1400px] px-4 pb-16 pt-32 sm:px-6 sm:pt-40">
        <Reveal>
          <p className="eyebrow text-muted-foreground">About</p>
          <h1 className="display-lg mt-4 max-w-3xl text-[clamp(2.25rem,6vw,4.5rem)] text-ink">
            We'd rather lose a sale than sell you a maybe.
          </h1>
          <p className="mt-6 max-w-xl text-lg text-muted-foreground">
            M.tech Electronics started because buying a phone here too often felt like a bet. We
            replaced the bet with a bench, a checklist and a camera.
          </p>
        </Reveal>
      </section>

      <section className="mx-auto w-full max-w-[1400px] px-4 pb-24 sm:px-6">
        <Parallax speed={0.1}>
          <div className="relative overflow-hidden rounded-[36px] border border-ink/10">
            <img
              src={bench}
              alt="A laptop being checked on the M.tech bench"
              loading="lazy"
              width={1024}
              height={1024}
              className="h-[280px] w-full object-cover sm:h-[440px]"
            />
            <MtechBag className="absolute bottom-6 right-6 size-16 text-ink/30" />
          </div>
        </Parallax>
      </section>

      <section className="mx-auto w-full max-w-[1400px] px-4 pb-24 sm:px-6">
        <Reveal>
          <h2 className="display-lg text-[clamp(1.75rem,4vw,3rem)] text-ink">The bench process</h2>
        </Reveal>
        <ol className="mt-12 border-t border-ink/10">
          {steps.map((step, i) => (
            <Reveal
              as="li"
              key={step.title}
              delay={i * 80}
              from="left"
              className="group grid list-none gap-2 border-b border-ink/10 py-7 sm:grid-cols-[80px_220px_1fr] sm:items-baseline"
            >
              <>
                <span className="text-xs font-bold tracking-[0.2em] text-muted-foreground">
                  0{i + 1}
                </span>
                <h3 className="text-2xl font-extrabold tracking-[-0.035em] text-ink transition-colors duration-300 group-hover:text-magenta">
                  {step.title}
                </h3>
                <p className="max-w-xl text-sm text-muted-foreground">{step.body}</p>
              </>
            </Reveal>
          ))}
        </ol>
      </section>
    </>
  );
}
