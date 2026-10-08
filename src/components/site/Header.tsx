import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Menu, ShoppingBag, X } from "lucide-react";
import { MtechMark } from "@/components/brand/MtechMark";
import { useCart } from "@/lib/cart";
import { cn } from "@/lib/utils";

const nav = [
  { to: "/shop", label: "Shop" },
  { to: "/finder", label: "Help me choose" },
  { to: "/trade-in", label: "Trade-in" },
  { to: "/account", label: "My orders" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
] as const;

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { count, setOpen } = useCart();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setMenuOpen(false), [pathname]);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-[padding,background-color,border-color] duration-500",
        scrolled ? "py-2" : "py-4",
      )}
    >
      <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-6">
        <div
          className={cn(
            "flex items-center justify-between gap-4 rounded-full border px-3 py-2 backdrop-blur-xl transition-all duration-500 sm:px-4",
            scrolled
              ? "border-ink/10 bg-paper/80 shadow-[0_12px_40px_-24px_oklch(0.2_0.011_275/0.6)]"
              : "border-transparent bg-transparent",
          )}
        >
          <Link to="/" className="group flex items-center gap-2" aria-label="M.tech Electronics home">
            <span className="grid size-9 place-items-center rounded-full bg-ink text-primary transition-transform duration-500 group-hover:rotate-[-8deg]">
              <MtechMark className="h-5 w-auto" />
            </span>
            <span className="text-lg font-extrabold tracking-[-0.05em] text-ink">m.tech</span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {nav.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="relative rounded-full px-4 py-2 text-sm font-medium text-ink/70 transition-colors hover:text-ink data-[status=active]:text-ink"
                activeProps={{ className: "bg-primary/25" }}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              to="/auth"
              className="hidden rounded-full px-3 py-2 text-xs font-semibold tracking-[0.14em] text-ink/60 uppercase transition-colors hover:text-ink sm:block"
            >
              Admin
            </Link>
            <Link
              to="/account"
              className="hidden rounded-full border border-ink/15 px-4 py-2 text-xs font-semibold tracking-[0.14em] text-ink uppercase transition-colors hover:border-ink hover:bg-ink hover:text-paper sm:block"
            >
              My orders
            </Link>

            <button
              type="button"
              onClick={() => setOpen(true)}
              className="relative grid size-10 place-items-center rounded-full bg-ink text-paper transition-transform duration-300 hover:scale-105"
              aria-label={`Open cart, ${count} item${count === 1 ? "" : "s"}`}
            >
              <ShoppingBag className="size-4" />
              {count > 0 ? (
                <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-primary text-[10px] font-bold text-ink">
                  {count}
                </span>
              ) : null}
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="grid size-10 place-items-center rounded-full border border-ink/15 text-ink md:hidden"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
            </button>
          </div>
        </div>

        {menuOpen ? (
          <div className="mt-2 overflow-hidden rounded-3xl border border-ink/10 bg-paper/95 p-2 backdrop-blur-xl md:hidden">
            {[...nav, { to: "/auth", label: "Staff login" } as const].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="block rounded-2xl px-4 py-3 text-base font-semibold text-ink transition-colors hover:bg-primary/25"
              >
                {item.label}
              </Link>
            ))}
          </div>
        ) : null}
      </div>
    </header>
  );
}