import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { getCartLines } from "./catalog.functions";
import type { CartVariant } from "./catalog-types";

export type CartLine = { variantId: string; qty: number };

type CartContextValue = {
  lines: CartLine[];
  detailed: { variant: CartVariant; qty: number }[];
  count: number;
  subtotal: number;
  loading: boolean;
  add: (variantId: string, qty?: number) => void;
  setQty: (variantId: string, qty: number) => void;
  remove: (variantId: string) => void;
  clear: () => void;
  open: boolean;
  setOpen: (open: boolean) => void;
};

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "mtech-cart-v2";

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [open, setOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [variants, setVariants] = useState<CartVariant[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setLines(JSON.parse(raw) as CartLine[]);
    } catch {
      /* ignore */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  }, [lines, hydrated]);

  const ids = lines.map((l) => l.variantId).join(",");
  useEffect(() => {
    if (!hydrated) return;
    const list = ids ? ids.split(",") : [];
    if (!list.length) {
      setVariants([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    getCartLines({ data: { ids: list } })
      .then((rows) => {
        if (!cancelled) setVariants(rows);
      })
      .catch(() => undefined)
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
        return prev.map((l) => (l.variantId === variantId ? { ...l, qty: l.qty + qty } : l));
      return [...prev, { variantId, qty }];
    });
    setOpen(true);
  }, []);

  const setQty = useCallback((variantId: string, qty: number) => {
    setLines((prev) =>
      qty <= 0
        ? prev.filter((l) => l.variantId !== variantId)
        : prev.map((l) => (l.variantId === variantId ? { ...l, qty } : l)),
    );
  }, []);

  const remove = useCallback((variantId: string) => {
    setLines((prev) => prev.filter((l) => l.variantId !== variantId));
  }, []);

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