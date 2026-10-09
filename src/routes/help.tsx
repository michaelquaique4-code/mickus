import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { Reveal } from "@/components/motion/Reveal";
import { HELP_TOPICS } from "@/lib/help-topics";
import { WHATSAPP_DISPLAY, WHATSAPP_NUMBER } from "@/lib/paystack";
import { searchItems } from "@/lib/search";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/help")({
  head: () => ({
    meta: [
      { title: "Help — How Do I…? | M.tech Electronics" },
      {
        name: "description",
        content:
          "Answers to common questions: how to buy, pay, trade in, track an order, and what UK used means.",
      },
      { property: "og:title", content: "Help — M.tech Electronics" },
      { property: "og:type", content: "website" },
    ],
  }),
  component: HelpPage,
});

function HelpPage() {
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const topics = searchItems(HELP_TOPICS, query, (t) => `${t.question} ${t.steps.join(" ")}`);

  return (
    <div className="mx-auto w-full max-w-[820px] px-4 pt-28 pb-24 sm:px-6 sm:pt-36">
      <Reveal>
        <p className="eyebrow text-muted-foreground">Help</p>
        <h1 className="t-display mt-3 text-ink">How can we help?</h1>
        <p className="t-body mt-3 max-w-xl text-muted-foreground">
          Type a word or pick a question. Every answer has simple steps.
        </p>
      </Reveal>

      <div className="relative mt-8">
        <Search
          className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 text-ink/50"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Try: delivery, pay, trade in, password"
          aria-label="Search help"
          autoComplete="off"
          className="min-h-14 w-full rounded-full border border-ink/15 bg-card pr-5 pl-13 text-ink outline-none transition-colors placeholder:text-muted-foreground focus:border-ink focus-visible:ring-2 focus-visible:ring-primary"
        />
      </div>

      <p className="t-secondary mt-3 text-muted-foreground" role="status" aria-live="polite">
        {query.trim()
          ? topics.length
            ? `${topics.length} answer${topics.length === 1 ? "" : "s"} for “${query.trim()}”`
            : `Nothing found for “${query.trim()}”.`
          : `${HELP_TOPICS.length} questions`}
      </p>

      <ul className="mt-4 space-y-3">
        {topics.map((t) => {
          const open = openId === t.id || (topics.length === 1 && query.trim() !== "");
          return (
            <li key={t.id} className="overflow-hidden rounded-3xl border border-ink/10 bg-card">
              <h2>
                <button
                  type="button"
                  onClick={() => setOpenId(open ? null : t.id)}
                  aria-expanded={open}
                  aria-controls={`help-${t.id}`}
                  className="t-body flex min-h-14 w-full items-center justify-between gap-4 px-5 py-3 text-left font-semibold text-ink"
                >
                  {t.question}
                  <ChevronDown
                    className={cn(
                      "size-5 shrink-0 text-ink/50 transition-transform [transition-duration:var(--motion-base)]",
                      open && "rotate-180",
                    )}
                    aria-hidden="true"
                  />
                </button>
              </h2>
              {open ? (
                <div id={`help-${t.id}`} className="border-t border-ink/10 px-5 py-4">
                  {t.steps.length === 1 ? (
                    <p className="t-body text-ink/80">{t.steps[0]}</p>
                  ) : (
                    <ol className="t-body list-decimal space-y-2 pl-5 text-ink/80">
                      {t.steps.map((step) => (
                        <li key={step}>{step}</li>
                      ))}
                    </ol>
                  )}
                  {t.action ? (
                    <Link
                      to={t.action.to}
                      className="t-secondary mt-4 inline-flex min-h-11 items-center rounded-full bg-ink px-5 font-semibold text-paper transition-transform active:scale-95"
                    >
                      {t.action.label}
                    </Link>
                  ) : null}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>

      {query.trim() && topics.length === 0 ? (
        <div className="mt-6 rounded-3xl bg-muted p-6 text-center">
          <p className="t-sub text-ink">We don't have that one written down yet.</p>
          <p className="t-secondary mt-1 text-muted-foreground">
            Ask us instead. A person will answer.
          </p>
        </div>
      ) : null}

      <a
        href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
          query.trim()
            ? `Hi M.tech, I need help with: ${query.trim()}`
            : "Hi M.tech, I need some help.",
        )}`}
        target="_blank"
        rel="noreferrer"
        className="t-secondary mt-8 flex min-h-14 items-center justify-center rounded-full bg-primary px-6 font-bold text-ink transition-transform active:scale-[0.98]"
      >
        Still stuck? Message us on WhatsApp · {WHATSAPP_DISPLAY}
      </a>
    </div>
  );
}
