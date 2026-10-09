import { useEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * One panel that behaves like the device it is on: a bottom sheet on phones (drag the handle down to close,
 * a quick flick also closes it, an early release springs back) and a side panel from 768px up.
 * Handles focus, Escape, page-scroll lock and hides itself from keyboards and screen readers while closed.
 */
export function AdaptiveSheet({
  open,
  onClose,
  title,
  titleExtra,
  children,
  footer,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  titleExtra?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const [drag, setDrag] = useState<{ dy: number; active: boolean }>({ dy: 0, active: false });
  const start = useRef<{ y: number; t: number } | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [open, onClose]);

  // Reset any half-finished drag when the sheet closes by another route.
  useEffect(() => {
    if (!open) setDrag({ dy: 0, active: false });
  }, [open]);

  const onPointerDown = (e: React.PointerEvent) => {
    start.current = { y: e.clientY, t: performance.now() };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDrag({ dy: 0, active: true });
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!start.current) return;
    setDrag({ dy: Math.max(0, e.clientY - start.current.y), active: true });
  };
  const onPointerUp = (e: React.PointerEvent) => {
    if (!start.current) return;
    const dy = Math.max(0, e.clientY - start.current.y);
    const speed = dy / Math.max(1, performance.now() - start.current.t); // px per ms
    start.current = null;
    if (dy > 120 || (dy > 24 && speed > 0.6)) onClose();
    setDrag({ dy: 0, active: false });
  };

  return (
    <>
      <div
        aria-hidden="true"
        onClick={onClose}
        className={cn(
          "fixed inset-0 z-[60] bg-black/40 backdrop-blur-[2px] transition-opacity",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        style={{ transitionDuration: "var(--motion-base)" }}
      />
      <aside
        role="dialog"
        aria-modal={open}
        aria-label={title}
        inert={!open}
        className={cn(
          "fixed z-[61] flex flex-col bg-background text-foreground shadow-[var(--shadow-3)]",
          // phone: bottom sheet
          "inset-x-0 bottom-0 max-h-[88dvh] rounded-t-[32px]",
          // 768px and up: right-hand panel
          "lg:inset-y-0 lg:right-0 lg:left-auto lg:max-h-none lg:w-[440px] lg:rounded-none lg:rounded-l-[32px]",
          open
            ? "translate-y-0 lg:translate-x-0"
            : "translate-y-full lg:translate-x-full lg:translate-y-0",
          !drag.active &&
            "transition-transform [transition-timing-function:cubic-bezier(0.16,1,0.3,1)]",
          className,
        )}
        style={{
          transitionDuration: drag.active ? "0ms" : "calc(var(--motion-slow) * 0.9)",
          transform: open && drag.dy > 0 ? `translateY(${drag.dy}px)` : undefined,
        }}
      >
        {/* drag handle: phones only */}
        <div
          className="flex min-h-8 cursor-grab touch-none items-center justify-center lg:hidden"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          aria-hidden="true"
        >
          <span className="h-1.5 w-12 rounded-full bg-ink/20" />
        </div>

        <div className="flex items-center justify-between gap-3 px-6 pt-1 pb-4 lg:pt-6">
          <div className="flex items-center gap-2">
            <h2 className="t-sub text-ink">{title}</h2>
            {titleExtra}
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="grid size-11 place-items-center rounded-full border border-ink/15 text-ink transition-colors hover:bg-ink hover:text-paper active:scale-95"
            aria-label={`Close ${title.toLowerCase()}`}
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-4">
          {children}
        </div>
        {footer ? (
          <div className="border-t border-ink/10 px-6 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            {footer}
          </div>
        ) : null}
      </aside>
    </>
  );
}
