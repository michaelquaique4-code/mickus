import { Monitor, Moon, Sun } from "lucide-react";
import { useAppearance, type Theme } from "@/lib/appearance";
import { cn } from "@/lib/utils";

const THEMES: { value: Theme; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "Auto", icon: Monitor },
];

/** Light / Dark / Auto and the Reduce motion switch. Used by the shop menu and the owner's console. */
export function AppearanceSettings({ className }: { className?: string }) {
  const { theme, setTheme, reduceMotion, setReduceMotion } = useAppearance();

  return (
    <section
      aria-labelledby="appearance-heading"
      className={cn("rounded-3xl bg-muted p-4", className)}
    >
      <h3 id="appearance-heading" className="t-secondary font-bold text-ink">
        How it looks
      </h3>
      <div role="radiogroup" aria-label="Colour theme" className="mt-3 grid grid-cols-3 gap-2">
        {THEMES.map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={theme === value}
            onClick={() => setTheme(value)}
            className={cn(
              "t-secondary flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl border font-semibold transition-colors active:scale-[0.97]",
              theme === value
                ? "border-ink bg-ink text-paper"
                : "border-ink/15 bg-background text-ink hover:border-ink",
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>
      <p className="t-caption mt-2 text-muted-foreground">Auto follows your phone or computer.</p>

      <div className="mt-4 flex min-h-12 items-center justify-between gap-4">
        <span>
          <span id="reduce-motion-label" className="t-secondary block font-semibold text-ink">
            Reduce motion
          </span>
          <span className="t-caption block text-muted-foreground">
            Fewer moving parts and quicker, calmer changes.
          </span>
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={reduceMotion}
          aria-labelledby="reduce-motion-label"
          onClick={() => setReduceMotion(!reduceMotion)}
          className={cn(
            "relative h-8 w-14 shrink-0 rounded-full transition-colors",
            reduceMotion ? "bg-primary" : "bg-ink/20",
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              "absolute top-1 left-1 size-6 rounded-full bg-white shadow transition-transform",
              reduceMotion && "translate-x-6",
            )}
          />
        </button>
      </div>
    </section>
  );
}
