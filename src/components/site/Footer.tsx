import { Link } from "@tanstack/react-router";
import { MtechMark } from "@/components/brand/MtechMark";

export function Footer() {
  return (
    <footer className="relative overflow-hidden bg-ink text-paper">
      <div className="mx-auto w-full max-w-[1400px] px-4 pb-10 pt-20 sm:px-6">
        <div className="flex flex-col gap-10 md:flex-row md:items-end md:justify-between">
          <div className="max-w-md">
            <p className="eyebrow text-primary">Mickus Tech Electrons</p>
            <p className="mt-4 text-2xl font-extrabold tracking-[-0.035em] text-paper">
              Delivery only. Bench-checked always. Ask us anything before you buy — we answer.
            </p>
          </div>
          <nav className="grid grid-cols-2 gap-x-10 gap-y-2 text-sm" aria-label="Footer">
            <Link to="/shop" className="text-paper/70 transition-colors hover:text-primary">
              Shop
            </Link>
            <Link to="/trade-in" className="text-paper/70 transition-colors hover:text-primary">
              Trade-in
            </Link>
            <Link to="/social" className="text-paper/70 transition-colors hover:text-primary">
              The Feed
            </Link>
            <Link to="/about" className="text-paper/70 transition-colors hover:text-primary">
              About
            </Link>
            <Link to="/investors" className="text-paper/70 transition-colors hover:text-primary">
              Investors
            </Link>
            <Link to="/contact" className="text-paper/70 transition-colors hover:text-primary">
              Contact
            </Link>
            <Link to="/cart" className="text-paper/70 transition-colors hover:text-primary">
              Bag
            </Link>
            <Link to="/auth" className="text-paper/70 transition-colors hover:text-primary">
              Admin
            </Link>
          </nav>
        </div>

        <div className="relative mt-16 flex items-end justify-between gap-6 border-t border-paper/10 pt-8">
          <p className="text-xs text-paper/50">
            © {new Date().getFullYear()} M.tech Electronics. Nationwide delivery.
          </p>
          <p className="text-xs text-paper/50">Payments secured by Paystack</p>
        </div>
      </div>
      <MtechMark className="pointer-events-none absolute -bottom-8 right-4 h-40 w-auto text-primary/15 sm:h-56" />
    </footer>
  );
}