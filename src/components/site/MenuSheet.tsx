import { Link } from "@tanstack/react-router";
import { ChevronRight, Monitor, Moon, Sun } from "lucide-react";
import { AdaptiveSheet } from "@/components/ui/adaptive-sheet";
import { useAppearance, type Theme } from "@/lib/appearance";
import { useMenu } from "@/lib/menu";
import { cn } from "@/lib/utils";

const LINKS = [
  { to: "/finder", label: "Help me choose", hint: "Tell us your budget, we'll pick for you" },
  { to: "/trade-in", label: "Trade in my phone", hint: "See what yours is worth in cedis" },
  { to: "/account", label: "My orders", hint: "Track a delivery" },
  { to: "/help", label: "Help", hint: "Answers to common questions" },
  {
    to: "/delivery-warranty",
    label: "Delivery & warranty",
    hint: "How long, how much, what's covered",
  },
  { to: "/about", label: "About M.tech", hint: "How we check every phone" },
  { to: "/contact", label: "Contact us", hint: "WhatsApp, TikTok, Instagram" },
] as const;

const THEMES: { value: Theme; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "Auto", icon: Monitor },
];

export function MenuSheet() {
  const { open, setOpen } = useMenu();
  const { theme, setTheme, reduceMotion, setReduceMotion } = useAppearance();
  const close = () => setOpen(false);

  return (
    <AdaptiveSheet open={open} onClose={close} title="Menu">
      <nav aria-label="More pages">
        <ul className="divide-y divide-ink/10">
          {LINKS.map((l) => (
            <li key={l.to}>
              <Link
                to={l.to}
                onClick={close}
                className="flex min-h-14 items-center justify-between gap-3 py-3 transition-colors active:bg-ink/5"
              >
                <span>
                  <span className="t-body block font-semibold text-ink">{l.label}</span>
                  <span className="t-secondary block text-muted-foreground">{l.hint}</span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-ink/40" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <section aria-labelledby="appearance-heading" className="mt-6 rounded-3xl bg-muted p-4">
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
                "flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl border t-secondary font-semibold transition-colors active:scale-[0.97]",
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

        <label className="mt-4 flex min-h-12 cursor-pointer items-center justify-between gap-4">
          <span>
            <span className="t-secondary block font-semibold text-ink">Reduce motion</span>
            <span className="t-caption block text-muted-foreground">
              Fewer moving parts and quicker, calmer changes.
            </span>
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={reduceMotion}
            aria-label="Reduce motion"
            onClick={() => setReduceMotion(!reduceMotion)}
            className={cn(
              "relative h-8 w-14 shrink-0 rounded-full transition-colors",
              reduceMotion ? "bg-primary" : "bg-ink/20",
            )}
          >
            <span
              className={cn(
                "absolute top-1 left-1 size-6 rounded-full bg-white shadow transition-transform",
                reduceMotion && "translate-x-6",
              )}
            />
          </button>
        </label>
      </section>

      <p className="mt-6 text-center">
        <Link
          to="/auth"
          onClick={close}
          className="t-caption inline-flex min-h-11 items-center text-muted-foreground underline underline-offset-4"
        >
          Staff sign in
        </Link>
      </p>
    </AdaptiveSheet>
  );
}
