// Tope Tour — Zustand auth + UI store

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { SafeUser, Language, ThemeId } from "./types";
import { translations } from "./i18n";

interface AppState {
  // Auth
  user: SafeUser | null;
  token: string | null;
  setUser: (user: SafeUser | null, token?: string | null) => void;
  logout: () => void;
  updateBalance: (balance: number) => void;
  patchUser: (patch: Partial<SafeUser>) => void;

  // UI
  language: Language;
  setLanguage: (lang: Language) => void;

  theme: ThemeId;
  setTheme: (theme: ThemeId) => void;

  darkMode: boolean;
  setDarkMode: (dark: boolean) => void;

  // Admin nav
  adminTab: string;
  setAdminTab: (tab: string) => void;

  // Player nav
  playerTab: string;
  setPlayerTab: (tab: string) => void;

  // Splash
  splashDone: boolean;
  setSplashDone: (done: boolean) => void;

  // Theme apply animation
  themeApplying: ThemeId | null;
  setThemeApplying: (t: ThemeId | null) => void;

  // Currency display
  showUSD: boolean;
  toggleCurrency: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      setUser: (user, token) =>
        set({
          user,
          token: token !== undefined ? token : get().token,
        }),
      logout: () =>
        set({ user: null, token: null, adminTab: "dashboard", playerTab: "home" }),
      updateBalance: (balance) => {
        const u = get().user;
        if (u) set({ user: { ...u, balance } });
      },
      patchUser: (patch) => {
        const u = get().user;
        if (u) set({ user: { ...u, ...patch } });
      },

      language: "en",
      setLanguage: (language) => {
        set({ language });
        const u = get().user;
        if (u) set({ user: { ...u, language } });
      },

      theme: "default",
      setTheme: (theme) => {
        set({ theme });
        const u = get().user;
        if (u) set({ user: { ...u, theme } });
      },

      darkMode: false,
      setDarkMode: (darkMode) => {
        set({ darkMode });
        const u = get().user;
        if (u) set({ user: { ...u, darkMode } });
      },

      adminTab: "dashboard",
      setAdminTab: (adminTab) => set({ adminTab }),

      playerTab: "home",
      setPlayerTab: (playerTab) => set({ playerTab }),

      splashDone: false,
      setSplashDone: (splashDone) => set({ splashDone }),

      themeApplying: null,
      setThemeApplying: (themeApplying) => set({ themeApplying }),

      showUSD: false,
      toggleCurrency: () => set({ showUSD: !get().showUSD }),
    }),
    {
      name: "tope-tour-store",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        user: s.user,
        token: s.token,
        language: s.language,
        theme: s.theme,
        darkMode: s.darkMode,
        adminTab: s.adminTab,
        playerTab: s.playerTab,
        splashDone: s.splashDone,
        showUSD: s.showUSD,
      }),
    }
  )
);

// Translation: call inside components (subscribes to language)
export function useT() {
  const lang = useAppStore((s) => s.language);
  const dict = (translations as any)[lang] ?? (translations as any).en;
  return (key: string): string => {
    const parts = key.split(".");
    let v: any = dict;
    for (const p of parts) {
      if (v && typeof v === "object" && p in v) v = v[p];
      else return key;
    }
    return typeof v === "string" ? v : key;
  };
}

// Non-hook translator (uses current state)
export function translate(key: string): string {
  const lang = useAppStore.getState().language;
  const dict = (translations as any)[lang] ?? (translations as any).en;
  const parts = key.split(".");
  let v: any = dict;
  for (const p of parts) {
    if (v && typeof v === "object" && p in v) v = v[p];
    else return key;
  }
  return typeof v === "string" ? v : key;
}
