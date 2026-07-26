import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Reveal } from "@/components/motion/Reveal";
import { useCart } from "@/lib/cart";
import { formatNaira } from "@/lib/products";
import { PAYSTACK_PAYMENT_LINK, WHATSAPP_NUMBER } from "@/lib/paystack";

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
    ],
  }),
  component: CartPage,
});

const DELIVERY_FLAT = 5000;

function CartPage() {
  const { detailed, subtotal, setQty, remove, count } = useCart();
  const [details, setDetails] = useState({ name: "", phone: "", email: "", address: "", city: "" });
  const [submitted, setSubmitted] = useState(false);

  const total = subtotal + (subtotal > 0 ? DELIVERY_FLAT : 0);
  const ready =
    details.name.trim() !== "" &&
    details.phone.trim() !== "" &&
    details.address.trim() !== "" &&
    details.city.trim() !== "" &&
    count > 0;

  const field =
    "w-full rounded-2xl border border-ink/15 bg-card px-4 py-3 text-sm text-ink outline-none transition-colors placeholder:text-muted-foreground focus:border-ink focus-visible:ring-2 focus-visible:ring-primary";

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 pb-24 pt-32 sm:px-6 sm:pt-40">
      <Reveal>
        <p className="eyebrow text-muted-foreground">Checkout</p>
        <h1 className="display-lg mt-4 text-[clamp(2rem,5vw,3.75rem)] text-ink">Your bag</h1>
      </Reveal>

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
              {detailed.map(({ product, qty }) => (
                <li
                  key={product.slug}
                  className="flex gap-4 rounded-[28px] border border-ink/10 bg-card p-4"
                >
                  <img
                    src={product.image}
                    alt={product.name}
                    loading="lazy"
                    width={1024}
                    height={1024}
                    className="size-24 shrink-0 rounded-2xl object-cover"
                  />
                  <div className="flex flex-1 flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="font-bold tracking-[-0.02em] text-ink">{product.name}</h2>
                        <p className="text-xs text-muted-foreground">
                          {product.condition === "new" ? "Brand new" : "UK used · graded"}
                        </p>
                      </div>
                      <span className="font-extrabold tracking-[-0.02em] text-ink">
                        {formatNaira(product.price * qty)}
                      </span>
                    </div>
                    <div className="mt-auto flex items-center gap-3 pt-3">
                      <label className="sr-only" htmlFor={`qty-${product.slug}`}>
                        Quantity for {product.name}
                      </label>
                      <input
                        id={`qty-${product.slug}`}
                        type="number"
                        min={1}
                        value={qty}
                        onChange={(e) => setQty(product.slug, Number(e.target.value))}
                        className="w-16 rounded-full border border-ink/15 px-3 py-1.5 text-center text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => remove(product.slug)}
                        className="text-xs text-muted-foreground underline underline-offset-4 hover:text-ink"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-10 rounded-[28px] border border-ink/10 bg-card p-6">
              <h2 className="eyebrow text-ink">Delivery details</h2>
              <p className="mt-2 text-xs text-muted-foreground">
                We deliver only — no walk-in shop. A rider or courier brings it to your address.
              </p>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <input
                  className={field}
                  placeholder="Full name"
                  aria-label="Full name"
                  value={details.name}
                  onChange={(e) => setDetails({ ...details, name: e.target.value })}
                />
                <input
                  className={field}
                  placeholder="Phone number"
                  aria-label="Phone number"
                  value={details.phone}
                  onChange={(e) => setDetails({ ...details, phone: e.target.value })}
                />
                <input
                  className={`${field} sm:col-span-2`}
                  placeholder="Email (for your receipt)"
                  aria-label="Email"
                  type="email"
                  value={details.email}
                  onChange={(e) => setDetails({ ...details, email: e.target.value })}
                />
                <input
                  className={`${field} sm:col-span-2`}
                  placeholder="Delivery address"
                  aria-label="Delivery address"
                  value={details.address}
                  onChange={(e) => setDetails({ ...details, address: e.target.value })}
                />
                <input
                  className={field}
                  placeholder="City / State"
                  aria-label="City or state"
                  value={details.city}
                  onChange={(e) => setDetails({ ...details, city: e.target.value })}
                />
              </div>
            </div>
          </div>

          <aside className="lg:sticky lg:top-32 lg:self-start">
            <div className="rounded-[28px] border border-ink/10 bg-ink p-6 text-paper">
              <h2 className="eyebrow text-primary">Order summary</h2>
              <dl className="mt-5 space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-paper/60">Subtotal</dt>
                  <dd>{formatNaira(subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-paper/60">Delivery (flat)</dt>
                  <dd>{formatNaira(DELIVERY_FLAT)}</dd>
                </div>
                <div className="flex justify-between border-t border-paper/15 pt-3 text-lg font-extrabold tracking-[-0.03em]">
                  <dt>Total</dt>
                  <dd className="text-primary">{formatNaira(total)}</dd>
                </div>
              </dl>

              {PAYSTACK_PAYMENT_LINK ? (
                <a
                  href={PAYSTACK_PAYMENT_LINK}
                  target="_blank"
                  rel="noreferrer"
                  aria-disabled={!ready}
                  onClick={(e) => {
                    if (!ready) e.preventDefault();
                  }}
                  className={`mt-6 block rounded-full py-4 text-center text-sm font-bold tracking-[0.12em] uppercase transition-transform duration-300 ${
                    ready
                      ? "bg-primary text-ink hover:scale-[1.02]"
                      : "cursor-not-allowed bg-paper/20 text-paper/50"
                  }`}
                >
                  Pay with Paystack
                </a>
              ) : (
                <button
                  type="button"
                  disabled={!ready}
                  onClick={() => setSubmitted(true)}
                  className={`mt-6 w-full rounded-full py-4 text-center text-sm font-bold tracking-[0.12em] uppercase transition-transform duration-300 ${
                    ready
                      ? "bg-primary text-ink hover:scale-[1.02]"
                      : "cursor-not-allowed bg-paper/20 text-paper/50"
                  }`}
                >
                  Pay with Paystack
                </button>
              )}

              {!ready ? (
                <p className="mt-3 text-xs text-paper/50">
                  Fill in your name, phone, address and city to continue.
                </p>
              ) : null}

              {submitted && !PAYSTACK_PAYMENT_LINK ? (
                <p className="mt-4 rounded-2xl bg-paper/10 p-4 text-xs text-paper/80">
                  Paystack isn't wired in yet — drop your Paystack payment link into
                  <code className="mx-1 rounded bg-paper/10 px-1">src/lib/paystack.ts</code>
                  and this button will send customers straight to it.
                </p>
              ) : null}

              <a
                href={`https://wa.me/${WHATSAPP_NUMBER}`}
                target="_blank"
                rel="noreferrer"
                className="mt-4 block text-center text-xs text-paper/60 underline underline-offset-4 hover:text-primary"
              >
                Prefer to talk first? Message us on WhatsApp
              </a>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}