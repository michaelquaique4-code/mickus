import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { AdaptiveSheet } from "@/components/ui/adaptive-sheet";
import { AppearanceSettings } from "@/components/ui/appearance-settings";
import { useMenu } from "@/lib/menu";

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

export function MenuSheet() {
  const { open, setOpen } = useMenu();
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

      <AppearanceSettings className="mt-6" />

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
