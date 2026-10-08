import { Link } from "@tanstack/react-router";
import { imageFit } from "@/lib/image-fit";
import { Minus, Plus, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { useCart } from "@/lib/cart";
import { formatCedi } from "@/lib/catalog-types";
import { MtechBag } from "@/components/brand/MtechMark";

export function CartDrawer() {
  const { open, setOpen, detailed, setQty, remove, subtotal, count, loadError } = useCart();
  const panelRef = useRef<HTMLElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);

    // Lock page scroll behind the drawer and move focus inside it; hand focus back on close.
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [open, setOpen]);

  return (
    <>
      <div
        aria-hidden="true"
        onClick={() => setOpen(false)}
        className={`fixed inset-0 z-[60] bg-ink/40 backdrop-blur-sm transition-opacity duration-400 ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal={open}
        aria-label="Your bag"
        // `inert` keeps the off-screen drawer out of the tab order and away from screen readers while closed.
        inert={!open}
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
            ref={closeRef}
            type="button"
            onClick={() => setOpen(false)}
            className="grid size-9 place-items-center rounded-full border border-ink/15 text-ink transition-colors hover:bg-ink hover:text-paper"
            aria-label="Close cart"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {loadError && count > 0 ? (
            <p role="alert" className="mb-4 rounded-xl bg-ink/5 p-3 text-xs text-ink">
              We couldn't load prices just now. Check your connection and reopen the bag.
            </p>
          ) : null}
          {detailed.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
              <MtechBag className="size-14 text-ink/20" />
              <p className="text-sm text-muted-foreground">
                {count > 0 && !loadError
                  ? "Loading your bag…"
                  : "Nothing in the bag yet. That's fixable."}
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
              {detailed.map(({ variant, qty }) => (
                <li
                  key={variant.variantId}
                  className="flex gap-3 rounded-2xl border border-ink/10 p-3"
                >
                  {variant.imageUrl ? (
                    <img
                      src={variant.imageUrl}
                      alt={variant.deviceName}
                      loading="lazy"
                      width={1024}
                      height={1024}
                      className={`size-20 shrink-0 rounded-xl bg-muted ${imageFit(variant.imageUrl, "p-1")}`}
                    />
                  ) : null}
                  <div className="flex flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-ink">{variant.deviceName}</p>
                      <button
                        type="button"
                        onClick={() => remove(variant.variantId)}
                        className="shrink-0 text-xs text-muted-foreground underline underline-offset-4 hover:text-ink"
                        aria-label={`Remove ${variant.deviceName}`}
                      >
                        Remove
                      </button>
                    </div>
                    <p className="text-xs text-muted-foreground">{variant.optionsLabel}</p>
                    <div className="mt-auto flex items-center justify-between pt-2">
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
                          onClick={() =>
                            setQty(variant.variantId, Math.min(qty + 1, variant.stockQuantity))
                          }
                          disabled={qty >= variant.stockQuantity}
                          className="grid size-8 place-items-center rounded-full hover:bg-primary/30 disabled:opacity-30"
                          aria-label={`Increase ${variant.deviceName} quantity`}
                        >
                          <Plus className="size-3.5" />
                        </button>
                      </div>
                      <span className="text-sm font-semibold text-ink">
                        {formatCedi(variant.priceGhs * qty)}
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
                {formatCedi(subtotal)}
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Delivery is added at checkout. Payment secured by Paystack.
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
