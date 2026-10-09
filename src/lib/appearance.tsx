import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Theme = "light" | "dark" | "system";

type AppearanceValue = {
  theme: Theme;
  setTheme: (t: Theme) => void;
  /** The theme actually on screen, with "system" resolved to what the device asks for. */
  resolved: "light" | "dark";
  reduceMotion: boolean;
  setReduceMotion: (on: boolean) => void;
};

const THEME_KEY = "mtech-theme";
const MOTION_KEY = "mtech-reduce-motion";

const Appearance = createContext<AppearanceValue | null>(null);

const read = (key: string) => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string) => {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* private mode: the choice still applies for this visit */
  }
};

/**
 * Runs in <head> before the page paints, so a dark-mode visitor never sees a white flash.
 * Keep it dependency-free: it is serialised into the HTML.
 */
export const appearanceBootScript = `(function(){try{var d=document.documentElement,t=localStorage.getItem("${THEME_KEY}")||"system",m=localStorage.getItem("${MOTION_KEY}");var dark=t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);d.classList.toggle("dark",dark);var r=m===null?matchMedia("(prefers-reduced-motion: reduce)").matches:m==="true";d.setAttribute("data-reduce-motion",String(r))}catch(e){}})()`;

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>("system");
  const [systemDark, setSystemDark] = useState(false);
  const [reduceMotion, setReduceState] = useState(false);

  // Read saved choices after hydration (the boot script already painted the right look).
  useEffect(() => {
    const saved = read(THEME_KEY);
    if (saved === "light" || saved === "dark" || saved === "system") setThemeState(saved);
    const motion = read(MOTION_KEY);
    setReduceState(
      motion === null
        ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
        : motion === "true",
    );

    const dark = window.matchMedia("(prefers-color-scheme: dark)");
    const sync = () => setSystemDark(dark.matches);
    sync();
    dark.addEventListener("change", sync);
    return () => dark.removeEventListener("change", sync);
  }, []);

  const resolved = theme === "system" ? (systemDark ? "dark" : "light") : theme;

  useEffect(() => {
    document.documentElement.classList.toggle("dark", resolved === "dark");
  }, [resolved]);

  useEffect(() => {
    document.documentElement.setAttribute("data-reduce-motion", String(reduceMotion));
  }, [reduceMotion]);

  const setTheme = useCallback((t: Theme) => {
    setThemeState(t);
    write(THEME_KEY, t);
  }, []);
  const setReduceMotion = useCallback((on: boolean) => {
    setReduceState(on);
    write(MOTION_KEY, String(on));
  }, []);

  const value = useMemo(
    () => ({ theme, setTheme, resolved, reduceMotion, setReduceMotion }),
    [theme, setTheme, resolved, reduceMotion, setReduceMotion],
  );
  return <Appearance.Provider value={value}>{children}</Appearance.Provider>;
}

export function useAppearance() {
  const ctx = useContext(Appearance);
  if (!ctx) throw new Error("useAppearance must be used inside AppearanceProvider");
  return ctx;
}
