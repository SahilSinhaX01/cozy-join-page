import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { accents, darkAccents, defaults, type Preferences } from "./preferences";

export type MakeAppearance = {
  dark: boolean;
  accent: keyof typeof accents;
  glass: boolean;
  frost: number;
  motion: boolean;
};

const STORAGE_KEY = "gitfit:make-appearance";

function loadAppearance(): MakeAppearance {
  if (typeof window === "undefined") {
    return {
      dark: defaults.dark,
      accent: defaults.accent,
      glass: defaults.glass,
      frost: defaults.frost,
      motion: defaults.motion,
    };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<MakeAppearance>;
      return {
        dark: parsed.dark ?? defaults.dark,
        accent: parsed.accent && parsed.accent in accents ? parsed.accent : defaults.accent,
        glass: parsed.glass ?? defaults.glass,
        frost: typeof parsed.frost === "number" ? parsed.frost : defaults.frost,
        motion: parsed.motion ?? defaults.motion,
      };
    }
    const prefsRaw = window.localStorage.getItem("gitfit:prefs");
    if (prefsRaw) {
      const prefs = JSON.parse(prefsRaw) as { theme?: string };
      const prefersDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
      const dark = prefs.theme === "dark" || (prefs.theme === "system" && prefersDark);
      return {
        dark,
        accent: defaults.accent,
        glass: defaults.glass,
        frost: defaults.frost,
        motion: defaults.motion,
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    dark: defaults.dark,
    accent: defaults.accent,
    glass: defaults.glass,
    frost: defaults.frost,
    motion: defaults.motion,
  };
}

type ThemeContextValue = {
  appearance: MakeAppearance;
  setAppearance: (next: MakeAppearance) => void;
  updateAppearance: (patch: Partial<MakeAppearance>) => void;
  accentColor: string;
};

const MakeThemeContext = createContext<ThemeContextValue | null>(null);

export function MakeThemeProvider({ children }: { children: ReactNode }) {
  const [appearance, setAppearanceState] = useState<MakeAppearance>(loadAppearance);

  useEffect(() => {
    setAppearanceState(loadAppearance());
  }, []);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.classList.toggle("dark", appearance.dark);
      document.documentElement.dataset.theme = appearance.dark ? "dark" : "light";
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(appearance));
    } catch {
      // ignore storage errors
    }
  }, [appearance]);

  function setAppearance(next: MakeAppearance) {
    setAppearanceState(next);
  }

  function updateAppearance(patch: Partial<MakeAppearance>) {
    setAppearanceState((prev) => ({ ...prev, ...patch }));
  }

  const accentColor = (appearance.dark ? darkAccents : accents)[appearance.accent];

  return (
    <MakeThemeContext.Provider value={{ appearance, setAppearance, updateAppearance, accentColor }}>
      {children}
    </MakeThemeContext.Provider>
  );
}

export function useMakeAppearance(): ThemeContextValue {
  const ctx = useContext(MakeThemeContext);
  if (!ctx) {
    return {
      appearance: {
        dark: defaults.dark,
        accent: defaults.accent,
        glass: defaults.glass,
        frost: defaults.frost,
        motion: defaults.motion,
      },
      setAppearance: () => {},
      updateAppearance: () => {},
      accentColor: accents.Violet,
    };
  }
  return ctx;
}

export type { Preferences };
