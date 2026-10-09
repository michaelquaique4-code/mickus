import { Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { imageFit } from "@/lib/image-fit";
import { prefersReducedMotion } from "@/components/motion/Parallax";
import { formatCedi, type DeviceSummary, type SeriesSummary } from "@/lib/catalog-types";

function useTilt() {
  const ref = useRef<HTMLDivElement | null>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const handlers = {
    onPointerMove: (e: React.PointerEvent) => {
      if (e.pointerType === "touch" || prefersReducedMotion()) return;
      const rect = ref.current?.getBoundingClientRect();
      if (!rect) return;
      setTilt({
        x: ((e.clientY - rect.top) / rect.height - 0.5) * -5,
        y: ((e.clientX - rect.left) / rect.width - 0.5) * 5,
      });
    },
    onPointerLeave: () => setTilt({ x: 0, y: 0 }),
  };
  const style = {
    transform: `perspective(900px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
    transition: "transform 500ms cubic-bezier(0.16,1,0.3,1)",
  };
  return { ref, handlers, style };
}

function ConditionChips({ conditions }: { conditions: ("new" | "used")[] }) {
  if (!conditions.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {conditions.map((c) => (
        <span key={c} className="sticker">
          {c === "new" ? "Brand new" : "UK used"}
        </span>
      ))}
    </div>
  );
}

/** Short mark for the watermark behind a series photo: "iPhone 17" -> "17", "Apple Watch" -> "WAT". */
function seriesMark(name: string) {
  const digits = name.match(/\d+/)?.[0];
  if (digits) return digits;
  return (name.split(" ").pop() ?? name).slice(0, 3).toUpperCase();
}

export function SeriesCard({
  series,
  headingLevel: Heading = "h3",
}: {
  series: SeriesSummary;
  /** Use "h2" when the page title is the h1 and the cards are its direct sections. */
  headingLevel?: "h2" | "h3";
}) {
  const { ref, handlers, style } = useTilt();
  return (
    <div
      ref={ref}
      {...handlers}
      style={style}
      className="group relative overflow-hidden rounded-3xl border border-ink/10 bg-card transition-shadow duration-500 hover:shadow-[0_24px_60px_-32px_oklch(0.2_0.011_275/0.5)]"
    >
      <Link to="/shop/$seriesSlug" params={{ seriesSlug: series.slug }} className="block">
        <div className="relative aspect-[4/3] overflow-hidden bg-muted">
          <span
            aria-hidden="true"
            className="absolute inset-0 grid place-items-center text-[9rem] leading-none font-extrabold tracking-[-0.08em] text-ink/[0.06] select-none"
          >
            {seriesMark(series.name)}
          </span>
          {series.heroImageUrl ? (
            <img
              src={series.heroImageUrl}
              alt=""
              loading="lazy"
              width={1024}
              height={1024}
              className={`relative size-full ${imageFit(series.heroImageUrl, "p-6")} transition-transform duration-700 [transition-timing-function:cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.05]`}
            />
          ) : null}
          <span className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-primary transition-transform duration-500 group-hover:scale-x-100" />
          <span className="absolute top-4 right-4 grid size-10 place-items-center rounded-full bg-paper/90 text-ink shadow-sm backdrop-blur transition-transform duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5">
            <ArrowUpRight className="size-4" />
          </span>
        </div>
        <div className="p-5">
          <Heading className="text-2xl font-extrabold tracking-[-0.04em] text-ink">
            {series.name}
          </Heading>
          {series.tagline ? (
            <p className="mt-1 text-sm text-muted-foreground">{series.tagline}</p>
          ) : null}
          <div className="mt-4 flex items-end justify-between gap-3">
            <div className="flex flex-col gap-2">
              <ConditionChips conditions={series.conditions} />
              <span className="text-xs tracking-[0.16em] text-muted-foreground uppercase">
                {series.deviceCount} model{series.deviceCount === 1 ? "" : "s"}
              </span>
            </div>
            {series.fromPriceGhs !== null ? (
              <span className="shrink-0 text-right text-sm font-extrabold tracking-[-0.02em] text-ink">
                from {formatCedi(series.fromPriceGhs)}
              </span>
            ) : null}
          </div>
        </div>
      </Link>
    </div>
  );
}

export function DeviceCard({
  device,
  seriesSlug,
  headingLevel: Heading = "h3",
  inStock,
}: {
  device: DeviceSummary;
  seriesSlug: string;
  headingLevel?: "h2" | "h3";
  /** When known, shows whether it can ship today. */
  inStock?: boolean;
}) {
  const { ref, handlers, style } = useTilt();
  return (
    <div
      ref={ref}
      {...handlers}
      style={style}
      className="group flex flex-col overflow-hidden rounded-3xl border border-ink/10 bg-card"
    >
      <Link
        to="/shop/$seriesSlug/$deviceSlug"
        params={{ seriesSlug, deviceSlug: device.slug }}
        className="relative block aspect-square overflow-hidden bg-muted"
        tabIndex={-1}
        aria-hidden="true"
      >
        {device.imageUrl ? (
          <img
            src={device.imageUrl}
            alt=""
            loading="lazy"
            width={1024}
            height={1024}
            className={`size-full ${imageFit(device.imageUrl, "p-6")} transition-transform duration-700 [transition-timing-function:cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]`}
          />
        ) : null}
        <span className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-primary transition-transform duration-500 group-hover:scale-x-100" />
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <div className="flex flex-wrap items-center gap-1.5">
          <ConditionChips conditions={device.conditions} />
          {inStock !== undefined ? (
            <span
              className={`t-caption inline-flex items-center gap-1.5 font-semibold ${
                inStock ? "text-ink" : "text-muted-foreground"
              }`}
            >
              <span
                aria-hidden="true"
                className={`size-2 rounded-full ${inStock ? "bg-[oklch(0.7_0.17_150)]" : "bg-ink/30"}`}
              />
              {inStock ? "In stock" : "Ask us"}
            </span>
          ) : null}
        </div>
        <Link to="/shop/$seriesSlug/$deviceSlug" params={{ seriesSlug, deviceSlug: device.slug }}>
          <Heading className="text-base font-bold tracking-[-0.02em] text-ink">
            {device.name}
          </Heading>
        </Link>
        {device.description ? (
          <p className="line-clamp-2 text-sm text-muted-foreground">{device.description}</p>
        ) : null}
        <div className="mt-4 flex items-center justify-between gap-3">
          {device.fromPriceGhs !== null ? (
            <span className="text-sm font-extrabold tracking-[-0.02em] text-ink">
              from {formatCedi(device.fromPriceGhs)}
            </span>
          ) : (
            <span className="text-sm text-muted-foreground">Ask us</span>
          )}
          <Link
            to="/shop/$seriesSlug/$deviceSlug"
            params={{ seriesSlug, deviceSlug: device.slug }}
            className="rounded-full border border-ink/15 px-4 py-2 text-xs font-bold tracking-[0.14em] text-ink uppercase transition-colors hover:border-ink"
            aria-label={`View ${device.name}`}
            tabIndex={-1}
          >
            View
          </Link>
        </div>
      </div>
    </div>
  );
}
