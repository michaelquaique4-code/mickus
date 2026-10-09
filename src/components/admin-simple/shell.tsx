import { Link } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import {
  CircleUserRound,
  Home,
  LogOut,
  Package,
  RefreshCw,
  Settings2,
  ShoppingBag,
  WifiOff,
} from "lucide-react";
import { AdaptiveSheet } from "@/components/ui/adaptive-sheet";
import { AppearanceSettings } from "@/components/ui/appearance-settings";
import { MtechMark } from "@/components/brand/MtechMark";
import { setAdminMode } from "@/lib/admin-mode";
import type { SimpleTab } from "@/lib/admin-simple";
import { cn } from "@/lib/utils";
import { ago } from "./data";

export const TABS: { id: SimpleTab; label: string; icon: typeof Home }[] = [
  { id: "home", label: "Home", icon: Home },
  { id: "orders", label: "Orders", icon: ShoppingBag },
  { id: "stock", label: "Stock", icon: Package },
  { id: "tradeins", label: "Trade-ins", icon: RefreshCw },
  { id: "people", label: "People", icon: CircleUserRound },
];

/**
 * The owner's calm console: five tabs, one job each. Bottom tabs on phones, a side bar on computers.
 * Always has a door to the full system.
 */
export function SimpleShell({
  tab,
  onTab,
  badges,
  updatedAt,
  onRefresh,
  refreshing,
  onSignOut,
  children,
}: {
  tab: SimpleTab;
  onTab: (t: SimpleTab) => void;
  /** A small number on a tab, e.g. orders waiting to be packed. */
  badges: Partial<Record<SimpleTab, number>>;
  updatedAt: number;
  onRefresh: () => void;
  refreshing: boolean;
  onSignOut: () => void;
  children: ReactNode;
}) {
  const [settings, setSettings] = useState(false);
  const [online, setOnline] = useState(true);
  const [, tick] = useState(0);

  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    const t = setInterval(() => tick((n) => n + 1), 30_000); // keeps "updated 3 min ago" honest
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
      clearInterval(t);
    };
  }, []);

  const tabButton = (t: (typeof TABS)[number], layout: "bottom" | "side") => {
    const active = tab === t.id;
    const badge = badges[t.id];
    return (
      <button
        key={t.id}
        type="button"
        onClick={() => onTab(t.id)}
        aria-current={active ? "page" : undefined}
        className={cn(
          "relative flex items-center font-semibold transition-colors active:scale-95",
          layout === "bottom"
            ? "t-caption min-h-14 flex-1 flex-col justify-center gap-0.5"
            : "t-body min-h-12 w-full gap-3 rounded-2xl px-4",
          active
            ? layout === "bottom"
              ? "text-ink"
              : "bg-ink text-paper"
            : "text-muted-foreground hover:text-ink",
        )}
      >
        <span className="relative">
          <t.icon className="size-5" aria-hidden="true" />
          {badge ? (
            <span className="absolute -top-1.5 -right-2.5 grid min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] leading-4 font-bold text-ink">
              {badge}
            </span>
          ) : null}
        </span>
        {t.label}
        {badge ? <span className="sr-only"> ({badge} need you)</span> : null}
      </button>
    );
  };

  return (
    <div className="min-h-dvh bg-background text-foreground lg:pl-64">
      {/* computers: side bar */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-ink/10 bg-card p-4 lg:flex">
        <div className="flex items-center gap-3 px-2 py-3">
          <span className="grid size-10 place-items-center rounded-full bg-ink text-primary">
            <MtechMark className="h-5 w-auto" />
          </span>
          <span>
            <span className="t-sub block text-ink">m.tech</span>
            <span className="t-caption block text-muted-foreground">Simple view</span>
          </span>
        </div>
        <nav aria-label="Sections" className="mt-4 flex flex-col gap-1">
          {TABS.map((t) => tabButton(t, "side"))}
        </nav>
        <div className="mt-auto space-y-2">
          <Link
            to="/admin/dashboard"
            onClick={() => setAdminMode("pro")}
            className="t-secondary flex min-h-12 items-center justify-center rounded-full border border-ink/15 px-4 font-semibold text-ink transition-colors hover:border-ink"
          >
            Open the full system
          </Link>
          <button
            type="button"
            onClick={() => setSettings(true)}
            className="t-secondary flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-4 font-semibold text-muted-foreground hover:text-ink"
          >
            <Settings2 className="size-4" aria-hidden="true" /> How it looks
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="t-secondary flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-4 font-semibold text-muted-foreground hover:text-ink"
          >
            <LogOut className="size-4" aria-hidden="true" /> Sign out
          </button>
        </div>
      </aside>

      {/* phones: top bar */}
      <header className="sticky top-0 z-30 border-b border-ink/10 bg-background/90 backdrop-blur-xl lg:hidden">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-2">
          <div className="flex items-center gap-2">
            <span className="grid size-9 place-items-center rounded-full bg-ink text-primary">
              <MtechMark className="h-4 w-auto" />
            </span>
            <span className="t-sub text-ink">m.tech</span>
            <span className="t-caption rounded-full bg-muted px-2 py-0.5 font-semibold text-muted-foreground">
              Simple
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSettings(true)}
            aria-label="Open settings"
            className="grid size-11 place-items-center rounded-full border border-ink/15 text-ink"
          >
            <Settings2 className="size-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {!online ? (
        <div
          role="status"
          className="t-secondary flex items-center justify-center gap-2 bg-ink px-4 py-2 text-center font-semibold text-paper"
        >
          <WifiOff className="size-4" aria-hidden="true" />
          You're offline. What you see may be out of date, and changes won't save.
        </div>
      ) : null}

      <main
        id="simple-main"
        className="mx-auto w-full max-w-3xl px-4 pt-5 pb-[calc(var(--tabbar-h)+2rem)] lg:pb-12"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <p className="t-caption text-muted-foreground" role="status" aria-live="polite">
            {refreshing ? "Updating…" : `Updated ${ago(updatedAt)}`}
          </p>
          <button
            type="button"
            onClick={onRefresh}
            className="t-caption inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 font-semibold text-muted-foreground hover:text-ink"
          >
            <RefreshCw
              className={cn("size-3.5", refreshing && "animate-spin")}
              aria-hidden="true"
            />
            Refresh
          </button>
        </div>
        {children}
      </main>

      {/* phones: bottom tabs */}
      <nav
        aria-label="Sections"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-ink/10 bg-background/92 backdrop-blur-xl lg:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="mx-auto flex max-w-lg">{TABS.map((t) => tabButton(t, "bottom"))}</div>
      </nav>

      <AdaptiveSheet open={settings} onClose={() => setSettings(false)} title="Settings">
        <AppearanceSettings />
        <div className="mt-4 space-y-2 lg:hidden">
          <Link
            to="/admin/dashboard"
            onClick={() => setAdminMode("pro")}
            className="t-secondary flex min-h-12 items-center justify-center rounded-full border border-ink/15 px-4 font-semibold text-ink"
          >
            Open the full system
          </Link>
          <button
            type="button"
            onClick={onSignOut}
            className="t-secondary flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-4 font-semibold text-muted-foreground"
          >
            <LogOut className="size-4" aria-hidden="true" /> Sign out
          </button>
        </div>
        <p className="t-caption mt-4 text-center text-muted-foreground">
          The full system has everything Simple doesn't: prices, discounts, trade-in rules.
        </p>
      </AdaptiveSheet>
    </div>
  );
}
