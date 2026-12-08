import { useEffect } from "react";
import { applyTheme, useThemeStore } from "@/store/useThemeStore";

/** Syncs theme from store to document (handles rehydration) */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = useThemeStore((s) => s.theme);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  return <>{children}</>;
}
