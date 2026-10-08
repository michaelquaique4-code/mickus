import type { ReactNode } from "react";
import { Reveal } from "@/components/motion/Reveal";

/** Shared shell for plain-language information pages (privacy, delivery & warranty). */
export function LegalPage({
  eyebrow,
  title,
  updated,
  children,
}: {
  eyebrow: string;
  title: string;
  updated: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-[820px] px-4 pb-24 pt-32 sm:px-6 sm:pt-40">
      <Reveal>
        <p className="eyebrow text-muted-foreground">{eyebrow}</p>
        <h1 className="display-lg mt-4 text-[clamp(2.25rem,6vw,4rem)] text-ink">{title}</h1>
        <p className="mt-4 text-sm text-muted-foreground">Last updated {updated}</p>
      </Reveal>
      <div className="mt-12 space-y-10 text-base leading-relaxed text-ink/80">{children}</div>
    </div>
  );
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-xl font-extrabold tracking-[-0.03em] text-ink">{title}</h2>
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  );
}
