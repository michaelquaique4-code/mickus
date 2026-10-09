import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import { getCartLines } from "./catalog.functions";
import type { CartVariant } from "./catalog-types";

export type CartLine = { variantId: string; qty: number };

/** Checkout rejects more than this per line, so the bag must never hold more. */
export const MAX_LINE_QTY = 10;

type CartContextValue = {
  lines: CartLine[];
  detailed: { variant: CartVariant; qty: number }[];
  count: number;
  subtotal: number;
  loading: boolean;
  /** True when the last attempt to price the bag failed (offline, server error). */
  loadError: boolean;
  add: (variantId: string, qty?: number) => void;
  setQty: (variantId: string, qty: number) => void;
  remove: (variantId: string) => void;
  clear: () => void;
  open: boolean;
  setOpen: (open: boolean) => void;
};

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "mtech-cart-v2";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const clampQty = (qty: number, stock = MAX_LINE_QTY) =>
  Math.max(1, Math.min(Math.floor(qty) || 1, MAX_LINE_QTY, Math.max(1, stock)));

/** localStorage is user-editable, so only accept well-formed lines. */
function parseLines(raw: string | null): CartLine[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const lines: CartLine[] = [];
    for (const item of parsed) {
      const line = item as Partial<CartLine>;
      if (typeof line?.variantId !== "string" || !UUID.test(line.variantId)) continue;
      if (seen.has(line.variantId)) continue;
      seen.add(line.variantId);
      lines.push({ variantId: line.variantId, qty: clampQty(Number(line.qty)) });
    }
    return lines.slice(0, 20);
  } catch {
    return [];
  }
}

function readStorage() {
  try {
    return parseLines(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [open, setOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [variants, setVariants] = useState<CartVariant[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const variantsRef = useRef<CartVariant[]>([]);
  variantsRef.current = variants;
  const linesRef = useRef<CartLine[]>([]);
  linesRef.current = lines;

  useEffect(() => {
    setLines(readStorage());
    setHydrated(true);

    // Keep several open tabs in sync.
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) setLines(readStorage());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      /* private mode or full storage: the bag still works for this visit */
    }
  }, [lines, hydrated]);

  const ids = lines.map((l) => l.variantId).join(",");
  useEffect(() => {
    if (!hydrated) return;
    const list = ids ? ids.split(",") : [];
    if (!list.length) {
      setVariants([]);
      setLoadError(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    getCartLines({ data: { ids: list } })
      .then((rows) => {
        if (cancelled) return;
        setVariants(rows);
        setLoadError(false);
        // Drop anything that was delisted or sold out, and trim quantities to what is left.
        const byId = new Map(rows.map((r) => [r.variantId, r]));
        setLines((prev) => {
          const next = prev
            .filter((l) => byId.has(l.variantId) && byId.get(l.variantId)!.stockQuantity > 0)
            .map((l) => ({ ...l, qty: clampQty(l.qty, byId.get(l.variantId)!.stockQuantity) }));
          const unchanged =
            next.length === prev.length && next.every((l, i) => l.qty === prev[i]!.qty);
          return unchanged ? prev : next;
        });
      })
      .catch(() => {
        if (!cancelled) setLoadError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [ids, hydrated]);

  const add = useCallback((variantId: string, qty = 1) => {
    setLines((prev) => {
      const found = prev.find((l) => l.variantId === variantId);
      if (found)
        return prev.map((l) =>
          l.variantId === variantId ? { ...l, qty: clampQty(l.qty + qty) } : l,
        );
      return [...prev, { variantId, qty: clampQty(qty) }];
    });
    setOpen(true);
  }, []);

  /** Take a line out, and say so with a way back: undo beats an "are you sure?" box. */
  const removeWithUndo = useCallback((variantId: string) => {
    const position = linesRef.current.findIndex((l) => l.variantId === variantId);
    if (position < 0) return;
    const line = linesRef.current[position]!;
    const name = variantsRef.current.find((v) => v.variantId === variantId)?.deviceName ?? "Item";
    setLines((prev) => prev.filter((l) => l.variantId !== variantId));
    toast(`Removed ${name}`, {
      duration: 6000,
      action: {
        label: "Undo",
        onClick: () =>
          setLines((prev) =>
            prev.some((l) => l.variantId === line.variantId)
              ? prev
              : [...prev.slice(0, position), line, ...prev.slice(position)],
          ),
      },
    });
  }, []);

  const setQty = useCallback(
    (variantId: string, qty: number) => {
      if (qty <= 0) {
        removeWithUndo(variantId);
        return;
      }
      setLines((prev) =>
        prev.map((l) => (l.variantId === variantId ? { ...l, qty: clampQty(qty) } : l)),
      );
    },
    [removeWithUndo],
  );

  const remove = removeWithUndo;

  const clear = useCallback(() => setLines([]), []);

  const detailed = useMemo(
    () =>
      lines
        .map((l) => {
          const variant = variants.find((v) => v.variantId === l.variantId);
          return variant ? { variant, qty: l.qty } : null;
        })
        .filter((v): v is { variant: CartVariant; qty: number } => v !== null),
    [lines, variants],
  );

  const value: CartContextValue = {
    lines,
    detailed,
    count: lines.reduce((sum, l) => sum + l.qty, 0),
    subtotal: detailed.reduce((sum, l) => sum + l.variant.priceGhs * l.qty, 0),
    loading,
    loadError,
    add,
    setQty,
    remove,
    clear,
    open,
    setOpen,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
