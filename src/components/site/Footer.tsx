import { Link } from "@tanstack/react-router";
import { MtechMark } from "@/components/brand/MtechMark";
import {
  INSTAGRAM_HANDLE,
  INSTAGRAM_URL,
  TIKTOK_HANDLE,
  TIKTOK_URL,
  WHATSAPP_DISPLAY,
  WHATSAPP_NUMBER,
} from "@/lib/paystack";

export function Footer() {
  return (
    <footer className="theme-fixed relative overflow-hidden bg-ink text-paper">
      <div className="relative z-10 mx-auto w-full max-w-[1400px] px-4 pb-10 pt-20 sm:px-6">
        <div className="flex flex-col gap-10 md:flex-row md:items-end md:justify-between">
          <div className="max-w-md">
            <p className="eyebrow text-primary">Mickus Tech Electronics</p>
            <p className="mt-4 text-2xl font-extrabold tracking-[-0.035em] text-paper">
              Delivery only. Checked on our bench, every time. Ask us anything before you buy: a
              real person answers.
            </p>
            <div className="mt-6 flex flex-wrap gap-2 text-xs font-semibold tracking-[0.1em] uppercase">
              <a
                href={`https://wa.me/${WHATSAPP_NUMBER}`}
                target="_blank"
                rel="noreferrer"
                className="rounded-full bg-primary px-4 py-3 text-ink"
              >
                WhatsApp {WHATSAPP_DISPLAY}
              </a>
              <a
                href={TIKTOK_URL}
                target="_blank"
                rel="noreferrer"
                className="rounded-full border border-paper/25 px-4 py-3 text-paper transition-colors hover:border-primary hover:text-primary"
              >
                TikTok @{TIKTOK_HANDLE}
              </a>
              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noreferrer"
                className="rounded-full border border-paper/25 px-4 py-3 text-paper transition-colors hover:border-primary hover:text-primary"
              >
                Instagram @{INSTAGRAM_HANDLE}
              </a>
            </div>
          </div>
          <nav className="grid grid-cols-2 gap-x-10 gap-y-2 text-sm" aria-label="Footer">
            <Link
              to="/shop"
              className="inline-flex min-h-11 items-center text-paper/70 transition-colors hover:text-primary"
            >
              Shop
            </Link>
            <Link
              to="/finder"
              className="inline-flex min-h-11 items-center text-paper/70 transition-colors hover:text-primary"
            >
              Help me choose
            </Link>
            <Link
              to="/trade-in"
              className="inline-flex min-h-11 items-center text-paper/70 transition-colors hover:text-primary"
            >
              Trade-in
            </Link>
            <Link
              to="/account"
              className="inline-flex min-h-11 items-center text-paper/70 transition-colors hover:text-primary"
            >
              My orders
            </Link>
            <Link
              to="/about"
              className="inline-flex min-h-11 items-center text-paper/70 transition-colors hover:text-primary"
            >
              About
            </Link>
            <Link
              to="/contact"
              className="inline-flex min-h-11 items-center text-paper/70 transition-colors hover:text-primary"
            >
              Contact
            </Link>
            <Link
              to="/help"
              className="inline-flex min-h-11 items-center text-paper/70 transition-colors hover:text-primary"
            >
              Help
            </Link>
            <Link
              to="/delivery-warranty"
              className="inline-flex min-h-11 items-center text-paper/70 transition-colors hover:text-primary"
            >
              Delivery &amp; warranty
            </Link>
            <Link
              to="/privacy"
              className="inline-flex min-h-11 items-center text-paper/70 transition-colors hover:text-primary"
            >
              Privacy
            </Link>
            <Link
              to="/auth"
              className="inline-flex min-h-11 items-center text-paper/70 transition-colors hover:text-primary"
            >
              Staff login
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
      <MtechMark className="pointer-events-none absolute -bottom-10 -right-6 z-0 h-40 w-auto text-primary/10 sm:h-56" />
    </footer>
  );
}
