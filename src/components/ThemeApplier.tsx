"use client";

import { useEffect } from "react";
import { useAppStore } from "@/lib/store";
import { getThemeById } from "@/lib/themes";

/**
 * Applies the current theme (data-theme attribute) and dark mode (class)
 * to <html> element. For dark-mode-only themes (neon, spiderman, garou),
 * forces dark class on.
 */
export default function ThemeApplier() {
  const theme = useAppStore((s) => s.theme);
  const darkMode = useAppStore((s) => s.darkMode);

  useEffect(() => {
    const root = document.documentElement;
    const meta = getThemeById(theme);
    root.setAttribute("data-theme", theme);

    // Dark-mode-only themes always get dark class
    const forceDark = meta?.darkModeOnly ?? false;
    if (forceDark || darkMode) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [theme, darkMode]);

  return null;
}
