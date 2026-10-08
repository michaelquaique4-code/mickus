import { Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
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

export function SeriesCard({ series }: { series: SeriesSummary }) {
  const { ref, handlers, style } = useTilt();
  return (
    <div
      ref={ref}
      {...handlers}
      style={style}
      className="group relative overflow-hidden rounded-[28px] border border-ink/10 bg-card"
    >
      <Link to="/shop/$seriesSlug" params={{ seriesSlug: series.slug }} className="block">
        <div className="relative aspect-[4/3] overflow-hidden bg-ink">
          {series.heroImageUrl ? (
            <img
              src={series.heroImageUrl}
              alt=""
              loading="lazy"
              width={1024}
              height={1024}
              className="size-full object-cover opacity-90 transition-transform duration-700 [transition-timing-function:cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]"
            />
          ) : null}
          <span className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-primary transition-transform duration-500 group-hover:scale-x-100" />
          <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
            <div>
              <h3 className="text-2xl font-extrabold tracking-[-0.04em] text-paper">
                {series.name}
              </h3>
              {series.tagline ? <p className="text-sm text-paper/70">{series.tagline}</p> : null}
            </div>
            <ArrowUpRight className="size-5 shrink-0 text-primary transition-transform duration-500 group-hover:-translate-y-1 group-hover:translate-x-1" />
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 p-5">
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
      </Link>
    </div>
  );
}

export function DeviceCard({ device, seriesSlug }: { device: DeviceSummary; seriesSlug: string }) {
  const { ref, handlers, style } = useTilt();
  return (
    <div
      ref={ref}
      {...handlers}
      style={style}
      className="group flex flex-col overflow-hidden rounded-[28px] border border-ink/10 bg-card"
    >
      <Link
        to="/shop/$seriesSlug/$deviceSlug"
        params={{ seriesSlug, deviceSlug: device.slug }}
        className="relative block aspect-square overflow-hidden bg-ink"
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
            className="size-full object-cover transition-transform duration-700 [transition-timing-function:cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]"
          />
        ) : null}
        <span className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-primary transition-transform duration-500 group-hover:scale-x-100" />
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <ConditionChips conditions={device.conditions} />
        <Link to="/shop/$seriesSlug/$deviceSlug" params={{ seriesSlug, deviceSlug: device.slug }}>
          <h3 className="text-base font-bold tracking-[-0.02em] text-ink">{device.name}</h3>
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
