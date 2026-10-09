import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Menu, ShoppingBag } from "lucide-react";
import { MtechMark } from "@/components/brand/MtechMark";
import { useCart } from "@/lib/cart";
import { useMenu } from "@/lib/menu";
import { cn } from "@/lib/utils";

const nav = [
  { to: "/shop", label: "Shop" },
  { to: "/finder", label: "Help me choose" },
  { to: "/trade-in", label: "Trade in" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
] as const;

// These pages open on a dark hero, so until the visitor scrolls the header uses light text.
const DARK_HERO_PATHS = new Set(["/", "/trade-in"]);

/**
 * Phones and tablets: just the logo and a Menu button (everything else is in the tab bar).
 * Computers (1024px and up): the full navigation, Account and the Bag.
 */
export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const { count, setOpen } = useCart();
  const { setOpen: setMenuOpen } = useMenu();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const onDark = !scrolled && DARK_HERO_PATHS.has(pathname);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-[padding] [transition-duration:var(--motion-base)]",
        scrolled ? "py-2" : "py-3 lg:py-4",
      )}
    >
      <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-6">
        <div
          className={cn(
            "flex items-center justify-between gap-4 rounded-full border px-3 py-1.5 backdrop-blur-xl transition-[background-color,border-color,box-shadow] [transition-duration:var(--motion-base)] sm:px-4",
            scrolled
              ? "border-ink/10 bg-background/85 shadow-[var(--shadow-2)]"
              : "border-transparent bg-transparent",
          )}
        >
          <Link
            to="/"
            className="group flex min-h-11 items-center gap-2"
            aria-label="M.tech Electronics home"
          >
            <span
              className={cn(
                "grid size-9 place-items-center rounded-full transition-[transform,background-color,color] duration-500 group-hover:rotate-[-8deg]",
                onDark ? "bg-primary text-ink" : "bg-ink text-primary",
              )}
            >
              <MtechMark className="h-5 w-auto" />
            </span>
            <span
              className={cn(
                "t-sub tracking-[-0.05em] transition-colors",
                onDark ? "text-paper" : "text-ink",
              )}
            >
              m.tech
            </span>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
            {nav.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "t-secondary relative inline-flex min-h-11 items-center rounded-full px-4 font-medium transition-colors",
                  onDark
                    ? "text-paper/80 hover:text-paper data-[status=active]:text-paper"
                    : "text-ink/70 hover:text-ink data-[status=active]:text-ink",
                )}
                activeProps={{ className: onDark ? "bg-paper/15" : "bg-primary/25" }}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              to="/account"
              className={cn(
                "t-secondary hidden min-h-11 items-center rounded-full border px-4 font-semibold transition-colors lg:inline-flex",
                onDark
                  ? "border-paper/25 text-paper hover:bg-paper hover:text-ink"
                  : "border-ink/15 text-ink hover:border-ink",
              )}
            >
              Account
            </Link>
            <button
              type="button"
              onClick={() => setOpen(true)}
              className={cn(
                "relative hidden size-11 place-items-center rounded-full transition-[transform,background-color,color] hover:scale-105 active:scale-95 lg:grid",
                onDark ? "bg-primary text-ink" : "bg-ink text-paper",
              )}
              aria-label={`Open bag, ${count} item${count === 1 ? "" : "s"}`}
            >
              <ShoppingBag className="size-4" />
              {count > 0 ? (
                <span className="absolute -top-1 -right-1 grid size-5 place-items-center rounded-full bg-primary text-[10px] font-bold text-ink ring-2 ring-background">
                  {count}
                </span>
              ) : null}
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className={cn(
                "grid size-11 place-items-center rounded-full border transition-[transform,background-color,color,border-color] active:scale-95",
                onDark
                  ? "border-paper/25 text-paper hover:bg-paper/10"
                  : "border-ink/15 text-ink hover:border-ink",
              )}
              aria-label="Open menu"
              aria-haspopup="dialog"
            >
              <Menu className="size-4" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
