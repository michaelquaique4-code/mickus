import { createFileRoute, Link } from "@tanstack/react-router";
import { imageFit } from "@/lib/image-fit";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import { Reveal } from "@/components/motion/Reveal";
import { useCart } from "@/lib/cart";
import { DELIVERY_FEE_GHS, formatCedi } from "@/lib/catalog-types";
import { startCheckout } from "@/lib/catalog.functions";
import { joinUpdatesList } from "@/lib/account.functions";
import { WHATSAPP_NUMBER } from "@/lib/paystack";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "Checkout | M.tech Electronics" },
      {
        name: "description",
        content:
          "Review your bag, add delivery details and pay securely with Paystack. Nationwide delivery in 1–3 working days.",
      },
      { property: "og:title", content: "Checkout | M.tech Electronics" },
      { property: "og:description", content: "Pay securely with Paystack. Delivered nationwide." },
      { property: "og:type", content: "website" },
      { name: "robots", content: "noindex" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const { detailed, lines, subtotal, setQty, remove, count, loading, loadError } = useCart();
  const checkout = useServerFn(startCheckout);
  const [details, setDetails] = useState({
    name: "",
    phone: "",
    email: "",
    address: "",
    city: "",
    notes: "",
  });
  const [busy, setBusy] = useState(false);
  const [notifyMe, setNotifyMe] = useState(false);
  const subscribe = useServerFn(joinUpdatesList);

  // Only allow paying once every line has been priced by the server.
  const priced = detailed.length > 0 && detailed.length === lines.length;
  const total = subtotal + (subtotal > 0 ? DELIVERY_FEE_GHS : 0);
  // Say exactly what is still missing, instead of a vague "fill in the form".
  const missing = [
    details.name.trim().length > 1 ? null : "your name",
    details.phone.trim().length > 6 ? null : "a phone number",
    /^\S+@\S+\.\S+$/.test(details.email.trim()) ? null : "a valid email",
    details.address.trim().length > 4 ? null : "a delivery address",
  ].filter(Boolean) as string[];
  const ready = missing.length === 0 && priced;
  const payLabel = busy ? "Opening Paystack…" : `Pay ${formatCedi(total)} securely`;

  const field =
    "w-full rounded-2xl border border-ink/15 bg-card px-4 py-3 text-sm text-ink outline-none transition-colors placeholder:text-muted-foreground focus:border-ink focus-visible:ring-2 focus-visible:ring-primary";

  async function pay() {
    if (!ready || busy) return;
    setBusy(true);
    try {
      const result = await checkout({
        data: {
          customer: {
            name: details.name.trim(),
            email: details.email.trim(),
            phone: details.phone.trim(),
            address: details.address.trim(),
            city: details.city.trim(),
            notes: details.notes.trim(),
          },
          lines: lines.map((l) => ({ variantId: l.variantId, qty: l.qty })),
          origin: window.location.origin,
        },
      });
      if (notifyMe) {
        await subscribe({
          data: {
            email: details.email.trim(),
            phone: details.phone.trim() || null,
            fullName: details.name.trim() || null,
            source: "checkout",
          },
        }).catch(() => undefined);
      }
      window.location.assign(result.authorizationUrl);
    } catch (error) {
      setBusy(false);
      toast.error(error instanceof Error ? error.message : "Checkout failed. Please try again.");
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 pb-40 pt-28 sm:px-6 sm:pt-40 lg:pb-24">
      <Reveal>
        <p className="eyebrow text-muted-foreground">Checkout</p>
        <h1 className="display-lg mt-4 text-[clamp(2rem,5vw,3.75rem)] text-ink">Your bag</h1>
      </Reveal>

      {loadError && count > 0 ? (
        <p
          role="alert"
          className="mt-8 rounded-2xl border border-ink/10 bg-card p-4 text-sm text-ink"
        >
          We couldn't load the prices for your bag. Check your connection and refresh the page.
        </p>
      ) : null}

      {count === 0 ? (
        <div className="mt-12 rounded-[32px] border border-ink/10 p-12 text-center">
          <p className="text-lg text-muted-foreground">Your bag is empty.</p>
          <Link
            to="/shop"
            className="mt-6 inline-block rounded-full bg-ink px-7 py-3.5 text-sm font-bold tracking-[0.12em] text-paper uppercase"
          >
            Start shopping
          </Link>
        </div>
      ) : (
        <div className="mt-12 grid gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <ul className="flex flex-col gap-4">
              {detailed.map(({ variant, qty }) => (
                <li
                  key={variant.variantId}
                  className="flex gap-4 rounded-3xl border border-ink/10 bg-card p-4"
                >
                  {variant.imageUrl ? (
                    <img
                      src={variant.imageUrl}
                      alt={variant.deviceName}
                      loading="lazy"
                      width={1024}
                      height={1024}
                      className={`size-24 shrink-0 rounded-2xl bg-muted ${imageFit(variant.imageUrl, "p-1.5")}`}
                    />
                  ) : null}
                  <div className="flex flex-1 flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="font-bold tracking-[-0.02em] text-ink">
                          {variant.deviceName}
                        </h2>
                        <p className="text-xs text-muted-foreground">{variant.optionsLabel}</p>
                      </div>
                      <span className="font-extrabold tracking-[-0.02em] text-ink">
                        {formatCedi(variant.priceGhs * qty)}
                      </span>
                    </div>
                    <div className="mt-auto flex items-center gap-3 pt-3">
                      <div className="flex items-center gap-1 rounded-full border border-ink/15">
                        <button
                          type="button"
                          onClick={() => setQty(variant.variantId, qty - 1)}
                          className="grid size-8 place-items-center rounded-full hover:bg-primary/30"
                          aria-label={`Decrease ${variant.deviceName} quantity`}
                        >
                          <Minus className="size-3.5" />
                        </button>
                        <span className="w-6 text-center text-sm font-semibold" aria-live="polite">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => setQty(variant.variantId, qty + 1)}
                          disabled={qty >= variant.stockQuantity}
                          className="grid size-8 place-items-center rounded-full hover:bg-primary/30 disabled:opacity-30"
                          aria-label={`Increase ${variant.deviceName} quantity`}
                        >
                          <Plus className="size-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => remove(variant.variantId)}
                        className="text-xs text-muted-foreground underline underline-offset-4 hover:text-ink"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <form
              id="checkout-form"
              className="mt-10 rounded-3xl border border-ink/10 bg-card p-6"
              onSubmit={(e) => {
                e.preventDefault();
                void pay();
              }}
            >
              <h2 className="t-sub text-ink">Where should we deliver?</h2>
              <p className="mt-2 text-xs text-muted-foreground">
                We deliver only — no walk-in shop. A rider or courier brings it to your address.
              </p>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <input
                  className={field}
                  placeholder="Full name"
                  aria-label="Full name"
                  autoComplete="name"
                  maxLength={80}
                  value={details.name}
                  onChange={(e) => setDetails({ ...details, name: e.target.value })}
                />
                <input
                  className={field}
                  placeholder="Phone number"
                  aria-label="Phone number"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  maxLength={24}
                  value={details.phone}
                  onChange={(e) => setDetails({ ...details, phone: e.target.value })}
                />
                <input
                  className={`${field} sm:col-span-2`}
                  placeholder="Email (for your receipt)"
                  aria-label="Email"
                  type="email"
                  autoComplete="email"
                  maxLength={120}
                  value={details.email}
                  onChange={(e) => setDetails({ ...details, email: e.target.value })}
                />
                <input
                  className={`${field} sm:col-span-2`}
                  placeholder="Delivery address"
                  aria-label="Delivery address"
                  autoComplete="street-address"
                  maxLength={240}
                  value={details.address}
                  onChange={(e) => setDetails({ ...details, address: e.target.value })}
                />
                <input
                  className={field}
                  placeholder="City / region"
                  aria-label="City or region"
                  autoComplete="address-level2"
                  maxLength={80}
                  value={details.city}
                  onChange={(e) => setDetails({ ...details, city: e.target.value })}
                />
                <input
                  className={field}
                  placeholder="Landmark or note (optional)"
                  aria-label="Delivery note"
                  maxLength={400}
                  value={details.notes}
                  onChange={(e) => setDetails({ ...details, notes: e.target.value })}
                />
                <label className="flex items-start gap-3 rounded-2xl border border-ink/10 bg-card p-4 text-sm text-ink sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={notifyMe}
                    onChange={(e) => setNotifyMe(e.target.checked)}
                    className="mt-0.5 size-4 accent-[oklch(0.86_0.176_92)]"
                  />
                  <span>Keep me posted about new stock and promos.</span>
                </label>
              </div>
            </form>
          </div>

          <aside className="lg:sticky lg:top-32 lg:self-start">
            <div className="theme-fixed rounded-3xl border border-ink/10 bg-ink p-6 text-paper">
              <h2 className="t-sub text-primary">Your order</h2>
              <dl className="mt-5 flex flex-col gap-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-paper/70">Subtotal</dt>
                  <dd>{formatCedi(subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-paper/70">Delivery</dt>
                  <dd>{formatCedi(DELIVERY_FEE_GHS)}</dd>
                </div>
                <div className="mt-3 flex justify-between border-t border-paper/15 pt-3 text-lg font-extrabold tracking-[-0.03em]">
                  <dt>Total</dt>
                  <dd className="text-primary">{formatCedi(total)}</dd>
                </div>
              </dl>

              <button
                type="submit"
                form="checkout-form"
                disabled={!ready || busy}
                className="mt-6 w-full rounded-full bg-primary py-4 text-sm font-bold tracking-[0.1em] text-ink uppercase transition-transform duration-300 hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {payLabel}
              </button>
              {!ready ? (
                <p className="mt-3 text-xs text-paper/60">
                  {loading || (count > 0 && !priced && !loadError)
                    ? "Updating your bag…"
                    : `Still needed: ${missing.join(", ")}.`}
                </p>
              ) : null}
              <a
                href={`https://wa.me/${WHATSAPP_NUMBER}`}
                target="_blank"
                rel="noreferrer"
                className="mt-3 block text-center text-xs text-paper/70 underline underline-offset-4"
              >
                Rather order on WhatsApp?
              </a>
            </div>
          </aside>
        </div>
      )}
      {count > 0 ? (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-ink/10 bg-background/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-xl lg:hidden">
          <div className="mx-auto flex max-w-lg items-center gap-4">
            <div className="min-w-0">
              <p className="t-caption text-muted-foreground">Total with delivery</p>
              <p className="t-sub text-ink">{formatCedi(total)}</p>
            </div>
            <button
              type="submit"
              form="checkout-form"
              disabled={!ready || busy}
              className="t-secondary ml-auto min-h-12 rounded-full bg-primary px-6 font-bold text-ink transition-transform active:scale-[0.97] disabled:opacity-40"
            >
              {busy ? "Opening…" : ready ? "Pay now" : "Add details"}
            </button>
          </div>
          {!ready && !busy ? (
            <p className="t-caption mx-auto mt-1 max-w-lg text-muted-foreground">
              {missing.length ? `Still needed: ${missing.join(", ")}.` : "Updating your bag…"}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
