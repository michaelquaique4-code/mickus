import { useScrollProgress } from "@/components/motion/Parallax";

/** Fixed left-edge scroll indicator — a thin brand rail with live progress. */
export function ScrollRail() {
  const progress = useScrollProgress();

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed left-4 top-1/2 z-40 hidden h-48 w-px -translate-y-1/2 bg-ink/10 lg:block"
    >
      <div
        className="w-px bg-primary transition-[height] duration-150"
        style={{ height: `${Math.min(100, progress * 100)}%` }}
      />
      <span className="absolute -left-1 top-full mt-3 block -rotate-90 origin-top-left text-[10px] font-bold tracking-[0.3em] text-ink/70 uppercase">
        scroll
      </span>
    </div>
  );
}
