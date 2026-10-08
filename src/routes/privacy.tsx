import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalPage, LegalSection } from "@/components/site/LegalPage";
import { WHATSAPP_DISPLAY, WHATSAPP_NUMBER } from "@/lib/paystack";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy — What We Keep and Why | M.tech Electronics" },
      {
        name: "description",
        content:
          "What personal information M.tech Electronics collects when you order, trade in or sign up, who sees it, and how to ask us to remove it.",
      },
      { property: "og:title", content: "Privacy — M.tech Electronics" },
      { property: "og:type", content: "website" },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <LegalPage eyebrow="Privacy" title="What we keep, and why." updated="5 October 2026">
      <p>
        We only collect what we need to deliver your order, value your trade-in or keep you posted
        if you ask us to. We don't sell your details.
      </p>

      <LegalSection title="What we collect">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="text-ink">When you order:</strong> your name, phone number, email,
            delivery address and any delivery note, plus what you bought and what you paid.
          </li>
          <li>
            <strong className="text-ink">When you book a trade-in:</strong> your name, phone number,
            optional WhatsApp number, and the details you gave about your device.
          </li>
          <li>
            <strong className="text-ink">When you create an account:</strong> your name, email,
            phone number and a password (stored securely by our sign-in provider, never in plain
            text).
          </li>
          <li>
            <strong className="text-ink">If you tick the updates box:</strong> your email and phone,
            so we can tell you about new stock and promos. You can opt out any time.
          </li>
          <li>
            <strong className="text-ink">When you use "Help me choose":</strong> the text you type
            is sent to an AI service to suggest products from our stock. Don't include personal
            details in it.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Who handles it">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="text-ink">Paystack</strong> takes your payment. We never see or store
            your card or mobile-money details.
          </li>
          <li>
            <strong className="text-ink">Our hosting and database provider</strong> stores orders,
            accounts and quotes.
          </li>
          <li>
            <strong className="text-ink">Delivery riders and couriers</strong> get your name, phone
            and address so they can reach you.
          </li>
          <li>
            <strong className="text-ink">TikTok and Instagram</strong> may set their own cookies
            when their videos load on our home page.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Your choices">
        <p>
          You can ask us to show you, correct or delete what we hold about you, or to stop marketing
          messages. Message us on{" "}
          <a
            href={`https://wa.me/${WHATSAPP_NUMBER}`}
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-ink underline decoration-primary decoration-2 underline-offset-4"
          >
            WhatsApp ({WHATSAPP_DISPLAY})
          </a>{" "}
          or use the{" "}
          <Link
            to="/contact"
            className="font-semibold text-ink underline decoration-primary decoration-2 underline-offset-4"
          >
            contact page
          </Link>
          . We may need to keep some order records for accounting.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
