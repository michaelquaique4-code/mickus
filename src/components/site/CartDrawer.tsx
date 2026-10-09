import { Link } from "@tanstack/react-router";
import { Minus, Plus } from "lucide-react";
import { AdaptiveSheet } from "@/components/ui/adaptive-sheet";
import { MtechBag } from "@/components/brand/MtechMark";
import { useCart } from "@/lib/cart";
import { DELIVERY_FEE_GHS, formatCedi } from "@/lib/catalog-types";
import { imageFit } from "@/lib/image-fit";

/** The Bag: a bottom sheet on phones, a side panel on computers. Shoppers never leave the page they were on. */
export function CartDrawer() {
  const { open, setOpen, detailed, setQty, remove, subtotal, count, loadError } = useCart();
  const close = () => setOpen(false);
  const has = detailed.length > 0;

  return (
    <AdaptiveSheet
      open={open}
      onClose={close}
      title="Your bag"
      titleExtra={
        count > 0 ? (
          <span className="t-caption rounded-full bg-primary px-2 py-0.5 font-bold text-ink">
            {count}
          </span>
        ) : null
      }
      footer={
        has ? (
          <div>
            <div className="flex items-baseline justify-between">
              <span className="t-secondary text-muted-foreground">Items</span>
              <span className="t-sub text-ink">{formatCedi(subtotal)}</span>
            </div>
            <p className="t-caption mt-1 text-muted-foreground">
              Delivery is {formatCedi(DELIVERY_FEE_GHS)}, added at checkout.
            </p>
            <Link
              to="/cart"
              onClick={close}
              className="t-secondary mt-4 flex min-h-12 items-center justify-center rounded-full bg-primary px-6 font-bold tracking-[0.04em] text-ink transition-transform active:scale-[0.98]"
            >
              Go to checkout · {formatCedi(subtotal + DELIVERY_FEE_GHS)}
            </Link>
          </div>
        ) : null
      }
    >
      {loadError && count > 0 ? (
        <p role="alert" className="t-secondary mb-4 rounded-2xl bg-muted p-3 text-ink">
          We couldn't load prices just now. Check your connection and open the bag again.
        </p>
      ) : null}

      {!has ? (
        <div className="flex flex-col items-center gap-3 py-12 text-center">
          <MtechBag className="size-14 text-ink/20" />
          <p className="t-sub text-ink">
            {count > 0 && !loadError ? "Loading your bag…" : "Your bag is empty"}
          </p>
          <p className="t-secondary max-w-xs text-muted-foreground">
            Add a phone and it will wait for you here. Not sure which one? We'll help you pick.
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <Link
              to="/shop"
              onClick={close}
              className="t-secondary inline-flex min-h-11 items-center rounded-full bg-ink px-5 font-semibold text-paper"
            >
              Browse the shop
            </Link>
            <Link
              to="/finder"
              onClick={close}
              className="t-secondary inline-flex min-h-11 items-center rounded-full border border-ink/15 px-5 font-semibold text-ink"
            >
              Help me choose
            </Link>
          </div>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {detailed.map(({ variant, qty }) => (
            <li key={variant.variantId} className="flex gap-3 rounded-3xl border border-ink/10 p-3">
              {variant.imageUrl ? (
                <img
                  src={variant.imageUrl}
                  alt=""
                  loading="lazy"
                  width={1024}
                  height={1024}
                  className={`size-20 shrink-0 rounded-2xl bg-muted ${imageFit(variant.imageUrl, "p-1")}`}
                />
              ) : null}
              <div className="flex min-w-0 flex-1 flex-col">
                <p className="t-secondary font-semibold text-ink">{variant.deviceName}</p>
                <p className="t-caption text-muted-foreground">{variant.optionsLabel}</p>
                <div className="mt-auto flex items-center justify-between pt-2">
                  <div className="flex items-center rounded-full border border-ink/15">
                    <button
                      type="button"
                      onClick={() => setQty(variant.variantId, qty - 1)}
                      className="grid size-11 place-items-center rounded-full active:bg-ink/10"
                      aria-label={
                        qty === 1
                          ? `Remove ${variant.deviceName} from the bag`
                          : `One fewer ${variant.deviceName}`
                      }
                    >
                      <Minus className="size-3.5" />
                    </button>
                    <span className="t-secondary w-6 text-center font-semibold" aria-live="polite">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQty(variant.variantId, qty + 1)}
                      disabled={qty >= variant.stockQuantity}
                      className="grid size-11 place-items-center rounded-full active:bg-ink/10 disabled:opacity-30"
                      aria-label={`One more ${variant.deviceName}`}
                    >
                      <Plus className="size-3.5" />
                    </button>
                  </div>
                  <div className="text-right">
                    <p className="t-secondary font-semibold text-ink">
                      {formatCedi(variant.priceGhs * qty)}
                    </p>
                    <button
                      type="button"
                      onClick={() => remove(variant.variantId)}
                      className="t-caption inline-flex min-h-8 items-center text-muted-foreground underline underline-offset-4"
                      aria-label={`Remove ${variant.deviceName}`}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </AdaptiveSheet>
  );
}
