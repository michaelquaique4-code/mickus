import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalPage, LegalSection } from "@/components/site/LegalPage";
import { DELIVERY_FEE_GHS, formatCedi } from "@/lib/catalog-types";
import { WHATSAPP_DISPLAY, WHATSAPP_NUMBER } from "@/lib/paystack";

export const Route = createFileRoute("/delivery-warranty")({
  head: () => ({
    meta: [
      { title: "Delivery & Warranty | M.tech Electronics" },
      {
        name: "description",
        content:
          "How M.tech Electronics delivers nationwide, how we grade used devices, and what warranty cover comes with new and UK used units.",
      },
      { property: "og:title", content: "Delivery & Warranty — M.tech Electronics" },
      { property: "og:type", content: "website" },
    ],
  }),
  component: DeliveryWarrantyPage,
});

function DeliveryWarrantyPage() {
  return (
    <LegalPage
      eyebrow="Delivery & warranty"
      title="What happens after you pay."
      updated="5 October 2026"
    >
      <p>
        There's no shop to visit. Everything is bench-checked first, then delivered to your door.
      </p>

      <LegalSection title="Delivery">
        <ul className="list-disc space-y-2 pl-5">
          <li>We deliver nationwide in 1–3 working days.</li>
          <li>
            Delivery is a flat {formatCedi(DELIVERY_FEE_GHS)} per order, shown in your bag before
            you pay.
          </li>
          <li>Every device goes out in padded M.tech packaging.</li>
          <li>Payment is taken securely by Paystack, and your receipt is emailed to you.</li>
          <li>
            Track an order any time from{" "}
            <Link
              to="/account"
              className="font-semibold text-ink underline decoration-primary decoration-2 underline-offset-4"
            >
              My orders
            </Link>
            .
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="How we grade used devices">
        <p>
          Every UK used unit is opened and tested across 42 checkpoints. We record its battery
          health, cosmetics and port function, and sell it as Grade A or A-. The exact unit is
          photographed before dispatch.
        </p>
      </LegalSection>

      <LegalSection title="Warranty">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="text-ink">Brand new:</strong> sealed box, full kit, 12-month
            warranty.
          </li>
          <li>
            <strong className="text-ink">UK used:</strong> 3-month M.tech cover.
          </li>
        </ul>
        <p>
          If something is wrong with your device, message us on{" "}
          <a
            href={`https://wa.me/${WHATSAPP_NUMBER}`}
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-ink underline decoration-primary decoration-2 underline-offset-4"
          >
            WhatsApp ({WHATSAPP_DISPLAY})
          </a>{" "}
          with your order number and we'll sort it out.
        </p>
      </LegalSection>

      <LegalSection title="Trade-ins">
        <p>
          Your estimate is based on what you tell us and is confirmed after a quick physical check,
          usually the same day. A booked quote holds for 7 days.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
