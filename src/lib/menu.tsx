import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

type MenuValue = { open: boolean; setOpen: (open: boolean) => void };
const MenuContext = createContext<MenuValue | null>(null);

/** Open/closed state of the Menu sheet, so the header and the phone tab bar can both open it. */
export function MenuProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const value = useMemo(() => ({ open, setOpen }), [open]);
  return <MenuContext.Provider value={value}>{children}</MenuContext.Provider>;
}

export function useMenu() {
  const ctx = useContext(MenuContext);
  if (!ctx) throw new Error("useMenu must be used inside MenuProvider");
  return ctx;
}
