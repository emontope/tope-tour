// Tope Tour — Theme metadata for 6 themes

import type { ThemeMeta, ThemeId } from "./types";

export const THEMES: ThemeMeta[] = [
  {
    id: "default",
    name: "Carbon Dark Red",
    nameBn: "কার্বন ডার্ক রেড",
    type: "default",
    darkModeOnly: false,
    colors: { primary: "#7D0D0D", secondary: "#FFFFFF", accent: "#1A1A1A" },
    description: "Default theme. Dark red + white. Supports dark/light toggle.",
  },
  {
    id: "neon",
    name: "Neon Glow",
    nameBn: "নিয়ন গ্লো",
    type: "free",
    darkModeOnly: true,
    colors: { primary: "#9D00FF", secondary: "#1A1A1A", accent: "#FFFFFF" },
    description: "Dark mode with neon purple glow. Free theme.",
  },
  {
    id: "ocean",
    name: "Ocean Blue",
    nameBn: "ওশান ব্লু",
    type: "free",
    darkModeOnly: false,
    colors: { primary: "#0066CC", secondary: "#E0F7FA", accent: "#FFFFFF" },
    description: "Light cyan with ocean blue. Free theme.",
  },
  {
    id: "spiderman",
    name: "Spider-Man",
    nameBn: "স্পাইডার-ম্যান",
    type: "paid",
    requires: "pro",
    darkModeOnly: true,
    colors: { primary: "#DC2626", secondary: "#0066FF", accent: "#1A1A1A" },
    description: "Red + blue with swinging Spider-Man character. Pro/Max only.",
  },
  {
    id: "lambo",
    name: "Baby Lamborghini",
    nameBn: "বেবি ল্যাম্বরগিনি",
    type: "paid",
    requires: "pro",
    darkModeOnly: false,
    colors: { primary: "#FFB6D9", secondary: "#FFFFFF", accent: "#1A1A1A" },
    description: "Baby pink + white with zooming Lambo. Pro/Max only.",
  },
  {
    id: "garou",
    name: "Cosmic Garou",
    nameBn: "কসমিক গারো",
    type: "paid",
    requires: "max",
    darkModeOnly: true,
    colors: { primary: "#9D4EDD", secondary: "#0a0a1a", accent: "#FFFFFF" },
    description: "Deep space cosmic theme with Garou character. Max only.",
  },
];

export function getThemeById(id: ThemeId): ThemeMeta | undefined {
  return THEMES.find((t) => t.id === id);
}

export function canUseTheme(
  theme: ThemeMeta,
  proStatus: "free" | "pro" | "max"
): boolean {
  if (theme.type === "default" || theme.type === "free") return true;
  if (theme.requires === "pro") return proStatus === "pro" || proStatus === "max";
  if (theme.requires === "max") return proStatus === "max";
  return false;
}
