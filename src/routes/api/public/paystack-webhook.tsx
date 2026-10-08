import { createFileRoute } from "@tanstack/react-router";

/** Hex-encoded HMAC-SHA512 of `body`, which is how Paystack signs webhook calls. */
async function sign(body: string, secret: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-512" },
    false,
    ["sign"],
  );
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body)));
  return Array.from(mac, (b) => b.toString(16).padStart(2, "0")).join("");
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// Paystack calls this when a charge succeeds, even if the customer closed the tab before
// returning to /checkout/callback. Without it a paid order could stay "pending" forever.
export const Route = createFileRoute("/api/public/paystack-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env["PAYSTACK_SECRET_KEY"];
        if (!secret) return new Response("Not configured", { status: 500 });

        const body = await request.text();
        const signature = request.headers.get("x-paystack-signature") ?? "";
        if (!safeEqual(signature, await sign(body, secret))) {
          return new Response("Invalid signature", { status: 401 });
        }

        let event: { event?: string; data?: { reference?: string } };
        try {
          event = JSON.parse(body);
        } catch {
          return new Response("Bad request", { status: 400 });
        }

        const reference = event.data?.reference;
        if (event.event === "charge.success" && reference) {
          // Re-check with Paystack instead of trusting the payload; verifyPayment is idempotent.
          const { verifyPayment } = await import("@/lib/catalog.server");
          await verifyPayment(reference);
        }
        return new Response("ok", { status: 200 });
      },
    },
  },
});
