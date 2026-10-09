import { Link, useRouterState } from "@tanstack/react-router";
import { Home, RefreshCw, ShoppingBag, Store, User } from "lucide-react";
import { useCart } from "@/lib/cart";
import { cn } from "@/lib/utils";

const tab =
  "relative flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 t-caption font-semibold text-muted-foreground transition-colors active:scale-95";

/**
 * Phone-only tab bar: the five things a shopper does, all within thumb reach.
 * The Bag opens as a sheet instead of a page, so shoppers never lose their place.
 */
export function BottomTabs() {
  const { count, setOpen, open } = useCart();
  const onCheckout = useRouterState({ select: (r) => r.location.pathname === "/cart" });
  // Checkout has its own pay bar, so the tabs would only be a distraction there.
  if (onCheckout) return null;

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-ink/10 bg-background/92 backdrop-blur-xl md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="mx-auto flex max-w-lg items-stretch">
        {[
          { to: "/", label: "Home", icon: Home, exact: true },
          { to: "/shop", label: "Shop", icon: Store },
          { to: "/trade-in", label: "Trade in", icon: RefreshCw },
        ].map(({ to, label, icon: Icon, exact }) => (
          <li key={to} className="flex flex-1">
            <Link
              to={to}
              activeOptions={{ exact: !!exact }}
              activeProps={{ className: "text-ink", "aria-current": "page" }}
              className={tab}
            >
              <Icon className="size-5" aria-hidden="true" />
              {label}
            </Link>
          </li>
        ))}
        <li className="flex flex-1">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label={`Bag, ${count} item${count === 1 ? "" : "s"}`}
            aria-haspopup="dialog"
            aria-expanded={open}
            className={cn(tab, open && "text-ink")}
          >
            <span className="relative">
              <ShoppingBag className="size-5" aria-hidden="true" />
              {count > 0 ? (
                <span className="absolute -top-1.5 -right-2.5 grid min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] leading-4 font-bold text-ink">
                  {count}
                </span>
              ) : null}
            </span>
            Bag
          </button>
        </li>
        <li className="flex flex-1">
          <Link
            to="/account"
            activeProps={{ className: "text-ink", "aria-current": "page" }}
            className={tab}
          >
            <User className="size-5" aria-hidden="true" />
            Account
          </Link>
        </li>
      </ul>
    </nav>
  );
}
