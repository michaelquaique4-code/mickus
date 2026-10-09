import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Reveal } from "@/components/motion/Reveal";
import {
  INSTAGRAM_HANDLE,
  INSTAGRAM_URL,
  TIKTOK_HANDLE,
  TIKTOK_URL,
  WHATSAPP_DISPLAY,
  WHATSAPP_NUMBER,
} from "@/lib/paystack";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — Ask Before You Buy | M.tech Electronics" },
      {
        name: "description",
        content:
          "Message M.tech Electronics on WhatsApp, TikTok or Instagram about stock, grades, delivery times or a device you're hunting for.",
      },
      { property: "og:title", content: "Contact — Ask Before You Buy" },
      {
        property: "og:description",
        content: "WhatsApp or DM us about stock, grades and delivery times.",
      },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  const [form, setForm] = useState({ name: "", contact: "", message: "" });

  const field =
    "w-full rounded-2xl border border-ink/15 bg-card px-4 py-3 text-sm text-ink outline-none transition-colors placeholder:text-muted-foreground focus:border-ink focus-visible:ring-2 focus-visible:ring-primary";

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 pb-24 pt-32 sm:px-6 sm:pt-40">
      <div className="grid gap-12 lg:grid-cols-2">
        <Reveal>
          <p className="eyebrow text-muted-foreground">Contact</p>
          <h1 className="display-lg mt-4 text-[clamp(2.25rem,6vw,4rem)] text-ink">
            Ask us anything. We actually reply.
          </h1>
          <p className="mt-6 max-w-md text-lg text-muted-foreground">
            Hunting a specific model? Want the real photos before you pay? Send a message — usually
            answered within the hour, 9am–8pm.
          </p>

          <div className="mt-10 space-y-3">
            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between rounded-2xl border border-ink/10 bg-card px-5 py-4 transition-colors hover:border-ink"
            >
              <span className="text-sm font-semibold text-ink">WhatsApp</span>
              <span className="text-sm text-muted-foreground">{WHATSAPP_DISPLAY}</span>
            </a>
            <a
              href={TIKTOK_URL}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between rounded-2xl border border-ink/10 bg-card px-5 py-4 transition-colors hover:border-ink"
            >
              <span className="text-sm font-semibold text-ink">TikTok</span>
              <span className="text-sm text-muted-foreground">@{TIKTOK_HANDLE}</span>
            </a>
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between rounded-2xl border border-ink/10 bg-card px-5 py-4 transition-colors hover:border-ink"
            >
              <span className="text-sm font-semibold text-ink">Instagram</span>
              <span className="text-sm text-muted-foreground">@{INSTAGRAM_HANDLE}</span>
            </a>
            <div className="flex items-center justify-between rounded-2xl border border-ink/10 bg-card px-5 py-4">
              <span className="text-sm font-semibold text-ink">Storefront</span>
              <span className="text-sm text-muted-foreground">Delivery only — no walk-ins</span>
            </div>
          </div>
        </Reveal>

        <Reveal delay={140} from="right">
          <form
            className="theme-fixed rounded-[32px] border border-ink/10 bg-ink p-7 text-paper sm:p-9"
            onSubmit={(e) => {
              e.preventDefault();
              const text = `Hi M.tech, I'm ${form.name.trim()} (${form.contact.trim()}). ${form.message.trim()}`;
              window.open(
                `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`,
                "_blank",
                "noopener",
              );
            }}
          >
            <h2 className="eyebrow text-primary">Send a message</h2>
            <div className="mt-6 space-y-3">
              <input
                className={field}
                placeholder="Your name"
                aria-label="Your name"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
              <input
                className={field}
                type="tel"
                placeholder="Phone number"
                aria-label="Phone number"
                required
                value={form.contact}
                onChange={(e) => setForm({ ...form, contact: e.target.value })}
              />
              <textarea
                className={`${field} min-h-36 resize-y`}
                placeholder="What are you looking for?"
                aria-label="Message"
                required
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
              />
            </div>
            <button
              type="submit"
              className="mt-5 w-full rounded-full bg-primary py-4 text-sm font-bold tracking-[0.12em] text-ink uppercase transition-transform duration-300 hover:scale-[1.02]"
            >
              Send on WhatsApp
            </button>
            <p className="mt-4 text-xs text-paper/60">
              Opens WhatsApp with your message ready — just tap send.
            </p>
          </form>
        </Reveal>
      </div>
    </div>
  );
}
