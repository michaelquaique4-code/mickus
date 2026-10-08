import { MtechBag, MtechMark } from "@/components/brand/MtechMark";

const items = [
  "Bench-checked",
  "42-point diagnostics",
  "Nationwide delivery",
  "New + UK used",
  "Real photos of real units",
  "Paystack secured",
];

export function Marquee() {
  // Two copies so the -50% keyframe loops seamlessly; the strip is decorative, so hide it from screen readers.
  const strip = [...items, ...items];

  return (
    <div className="relative overflow-x-clip py-2">
      <div className="relative -rotate-[1.2deg] border-y border-ink bg-primary py-3 select-none">
        <p className="sr-only">{items.join(". ")}.</p>
        <div className="marquee-track items-center gap-8" aria-hidden="true">
          {strip.map((item, i) => (
            <span key={`${item}-${i}`} className="flex items-center gap-8 whitespace-nowrap">
              <span className="text-sm font-bold tracking-[0.18em] text-ink uppercase">{item}</span>
              {i % 2 === 0 ? (
                <MtechMark className="h-4 w-auto text-ink" />
              ) : (
                <MtechBag className="h-4 w-auto text-ink" />
              )}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
