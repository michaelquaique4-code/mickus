import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, XCircle } from "lucide-react";
import { useCart } from "@/lib/cart";
import { formatCedi, type OrderConfirmation } from "@/lib/catalog-types";
import { confirmPayment } from "@/lib/catalog.functions";

export const Route = createFileRoute("/checkout/callback")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Order confirmation | M.tech Electronics" },
      {
        name: "description",
        content: "Your M.tech Electronics order status and receipt after Paystack payment.",
      },
      { property: "og:title", content: "Order confirmation | M.tech Electronics" },
      { property: "og:description", content: "Payment status for your M.tech order." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CallbackPage,
});

function CallbackPage() {
  const verify = useServerFn(confirmPayment);
  const { clear } = useCart();
  const [order, setOrder] = useState<OrderConfirmation | null>(null);
  const [state, setState] = useState<"loading" | "done" | "error">("loading");

  useEffect(() => {
    const reference = new URLSearchParams(window.location.search).get("reference");
    if (!reference) {
      setState("error");
      return;
    }
    verify({ data: { reference } })
      .then((result) => {
        setOrder(result);
        setState(result ? "done" : "error");
        if (result?.paymentStatus === "paid") clear();
      })
      .catch(() => setState("error"));
  }, [verify, clear]);

  const paid = order?.paymentStatus === "paid";

  return (
    <div className="mx-auto w-full max-w-[760px] px-4 pb-24 pt-36 sm:px-6 sm:pt-44">
      {state === "loading" ? (
        <p className="text-center text-muted-foreground">Confirming your payment…</p>
      ) : null}

      {state === "error" ? (
        <div className="rounded-[32px] border border-ink/10 bg-card p-10 text-center">
          <XCircle className="mx-auto size-10 text-magenta" />
          <h1 className="display-lg mt-4 text-3xl text-ink">We couldn't confirm that payment.</h1>
          <p className="mt-3 text-muted-foreground">
            If money left your account, message us with your reference and we'll sort it out today.
          </p>
          <Link to="/contact" className="mt-6 inline-block rounded-full bg-ink px-6 py-3 text-sm font-bold text-paper">
            Contact us
          </Link>
        </div>
      ) : null}

      {state === "done" && order ? (
        <div className="rounded-[32px] border border-ink/10 bg-card p-8 sm:p-10">
          {paid ? (
            <CheckCircle2 className="size-10 text-turquoise" />
          ) : (
            <XCircle className="size-10 text-magenta" />
          )}
          <h1 className="display-lg mt-4 text-[clamp(1.75rem,4vw,2.75rem)] text-ink">
            {paid ? "Paid. We're packing it." : "That payment didn't go through."}
          </h1>
          <p className="mt-3 text-muted-foreground">
            Order <span className="font-semibold text-ink">{order.orderNumber}</span> ·{" "}
            {order.customerName} · {order.email}
          </p>

          <ul className="mt-8 flex flex-col gap-3 border-t border-ink/10 pt-6">
            {order.items.map((item, i) => (
              <li key={i} className="flex items-start justify-between gap-4 text-sm">
                <span>
                  <span className="font-semibold text-ink">{item.name}</span>
                  {item.options ? (
                    <span className="block text-xs text-muted-foreground">{item.options}</span>
                  ) : null}
                </span>
                <span className="shrink-0 text-ink">
                  {item.quantity} × {formatCedi(item.price)}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-6 flex items-center justify-between border-t border-ink/10 pt-5 text-lg font-extrabold tracking-[-0.03em] text-ink">
            <span>Total</span>
            <span>{formatCedi(order.totalGhs)}</span>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/shop" className="rounded-full bg-ink px-6 py-3 text-sm font-bold text-paper">
              Keep shopping
            </Link>
            {!paid ? (
              <Link
                to="/cart"
                className="rounded-full border border-ink/15 px-6 py-3 text-sm font-bold text-ink"
              >
                Try again
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
