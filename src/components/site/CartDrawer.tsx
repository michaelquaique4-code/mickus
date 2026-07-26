import { Link } from "@tanstack/react-router";
import { Minus, Plus, X } from "lucide-react";
import { useEffect } from "react";
import { useCart } from "@/lib/cart";
import { formatNaira } from "@/lib/products";
import { MtechBag } from "@/components/brand/MtechMark";

export function CartDrawer() {
  const { open, setOpen, detailed, setQty, remove, subtotal, count } = useCart();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setOpen]);

  return (
    <>
      <div
        aria-hidden={!open}
        onClick={() => setOpen(false)}
        className={`fixed inset-0 z-[60] bg-ink/40 backdrop-blur-sm transition-opacity duration-400 ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />
      <aside
        role="dialog"
        aria-label="Your bag"
        aria-hidden={!open}
        className={`fixed right-0 top-0 z-[61] flex h-dvh w-full max-w-[440px] flex-col bg-paper transition-transform duration-500 [transition-timing-function:cubic-bezier(0.16,1,0.3,1)] ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-ink/10 px-6 py-5">
          <div className="flex items-center gap-2">
            <MtechBag className="size-5 text-ink" />
            <h2 className="eyebrow text-ink">Your bag · {count}</h2>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="grid size-9 place-items-center rounded-full border border-ink/15 text-ink transition-colors hover:bg-ink hover:text-paper"
            aria-label="Close cart"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {detailed.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
              <MtechBag className="size-14 text-ink/20" />
              <p className="text-sm text-muted-foreground">
                Nothing in the bag yet. That's fixable.
              </p>
              <Link
                to="/shop"
                onClick={() => setOpen(false)}
                className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-paper"
              >
                Browse the shop
              </Link>
            </div>
          ) : (
            <ul className="flex flex-col gap-4">
              {detailed.map(({ product, qty }) => (
                <li key={product.slug} className="flex gap-3 rounded-2xl border border-ink/10 p-3">
                  <img
                    src={product.image}
                    alt={product.name}
                    loading="lazy"
                    width={1024}
                    height={1024}
                    className="size-20 shrink-0 rounded-xl object-cover"
                  />
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-ink">{product.name}</p>
                      <button
                        type="button"
                        onClick={() => remove(product.slug)}
                        className="text-xs text-muted-foreground underline underline-offset-4 hover:text-ink"
                      >
                        Remove
                      </button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {product.condition === "new" ? "Brand new" : "UK used · graded"}
                    </p>
                    <div className="mt-auto flex items-center justify-between">
                      <div className="flex items-center gap-1 rounded-full border border-ink/15">
                        <button
                          type="button"
                          onClick={() => setQty(product.slug, qty - 1)}
                          className="grid size-8 place-items-center rounded-full hover:bg-primary/30"
                          aria-label={`Decrease ${product.name} quantity`}
                        >
                          <Minus className="size-3.5" />
                        </button>
                        <span className="w-6 text-center text-sm font-semibold">{qty}</span>
                        <button
                          type="button"
                          onClick={() => setQty(product.slug, qty + 1)}
                          className="grid size-8 place-items-center rounded-full hover:bg-primary/30"
                          aria-label={`Increase ${product.name} quantity`}
                        >
                          <Plus className="size-3.5" />
                        </button>
                      </div>
                      <span className="text-sm font-semibold text-ink">
                        {formatNaira(product.price * qty)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {detailed.length > 0 ? (
          <div className="border-t border-ink/10 px-6 py-5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="text-lg font-extrabold tracking-[-0.03em] text-ink">
                {formatNaira(subtotal)}
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Delivery calculated at checkout. Payment secured by Paystack.
            </p>
            <Link
              to="/cart"
              onClick={() => setOpen(false)}
              className="mt-4 block rounded-full bg-primary py-3.5 text-center text-sm font-bold tracking-[0.06em] text-ink uppercase transition-transform duration-300 hover:scale-[1.02]"
            >
              Checkout
            </Link>
          </div>
        ) : null}
      </aside>
    </>
  );
}