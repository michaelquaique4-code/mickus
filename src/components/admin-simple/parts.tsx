import type { ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

/** A tab that has nothing yet: say what it is for, why it matters, and give one big button. */
export function Teach({ title, why, action }: { title: string; why: string; action?: ReactNode }) {
  return (
    <div className="rounded-3xl border border-dashed border-ink/20 bg-card p-6 text-center">
      <h2 className="t-heading text-ink">{title}</h2>
      <p className="t-body mx-auto mt-2 max-w-sm text-muted-foreground">{why}</p>
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}

export function Failed({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-3xl bg-muted p-6 text-center">
      <AlertTriangle className="mx-auto size-6 text-ink" aria-hidden="true" />
      <h2 className="t-sub mt-2 text-ink">Couldn't load {what}</h2>
      <p className="t-secondary mt-1 text-muted-foreground">
        Check your connection, then try again. Nothing was changed.
      </p>
      <button type="button" onClick={onRetry} className={cn(btn("dark"), "mt-4")}>
        Try again
      </button>
    </div>
  );
}

export function Skeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-28 animate-pulse rounded-3xl bg-muted" />
      ))}
    </div>
  );
}

export function btn(kind: "dark" | "yellow" | "line" | "quiet" | "danger") {
  return cn(
    "t-secondary inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 font-semibold transition-all active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50",
    kind === "dark" && "bg-ink text-paper hover:opacity-90",
    kind === "yellow" && "bg-primary text-ink hover:brightness-95",
    kind === "line" && "border border-ink/15 text-ink hover:border-ink",
    kind === "quiet" && "text-muted-foreground hover:text-ink",
    kind === "danger" && "border border-destructive/40 text-destructive hover:bg-destructive/10",
  );
}

export function Chips<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; count?: number }[];
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "t-secondary min-h-11 rounded-full border px-4 font-semibold transition-colors active:scale-[0.97]",
            value === o.value
              ? "border-ink bg-ink text-paper"
              : "border-ink/15 bg-background text-ink hover:border-ink",
          )}
        >
          {o.label}
          {o.count ? <span className="ml-1.5 opacity-70">{o.count}</span> : null}
        </button>
      ))}
    </div>
  );
}

export function Pill({
  tone,
  children,
}: {
  tone: "action" | "progress" | "done" | "muted";
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "t-caption inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-semibold",
        tone === "action" && "bg-primary text-ink",
        tone === "progress" && "bg-ink text-paper",
        tone === "done" && "bg-muted text-ink",
        tone === "muted" && "bg-muted text-muted-foreground",
      )}
    >
      {children}
    </span>
  );
}
