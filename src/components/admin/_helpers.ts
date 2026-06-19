"use client";

// Shared admin-only UI helpers
import type { ReactNode, SVGProps } from "react";

export type IconType = (props: SVGProps<SVGSVGElement> & { size?: number }) => ReactNode;

export function fmtDateTime(iso: string, lang: string = "en"): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString(lang === "bn" ? "bn-BD" : "en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function fmtDate(iso: string, lang: string = "en"): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

// Convert ISO -> "YYYY-MM-DD" for date inputs
export function toDateInput(iso: string | null): string {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toISOString().slice(0, 10);
  } catch {
    return "";
  }
}

// Convert ISO -> "HH:MM" for time inputs
export function toTimeInput(iso: string | null): string {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toTimeString().slice(0, 5);
  } catch {
    return "";
  }
}

// Combine date + time inputs into ISO
export function combineDateTime(date: string, time: string): string {
  if (!date) return new Date().toISOString();
  const dt = new Date(`${date}T${time || "00:00"}`);
  return dt.toISOString();
}

export function avatarFallback(name: string): string {
  return (name || "?").trim().slice(0, 1).toUpperCase();
}

// Convert ISO to datetime-local input value
export function toDatetimeLocal(iso: string | null): string {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return "";
  }
}

// Hex color constants — used for dynamic inline style props (status colors,
// action colors, etc.). Static surfaces/buttons use Tailwind classes instead.
export const NAVY = "#0B0D55";
export const BLUE = "#00518E";
export const GREEN = "#16A34A";
export const AMBER = "#D97706";
export const RED = "#DC2626";
export const GOLD = "#D4A017";

// Shared Tailwind class strings — pure Tailwind, NO glass / theme variables.
export const CARD = "bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg shadow-sm";
export const CARD_XL = "bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl shadow-sm";
export const DIALOG = "bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg shadow-xl";
export const INPUT =
  "w-full px-3 py-2 bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition";
export const BTN_PRIMARY =
  "px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed";
export const BTN_SECONDARY =
  "px-3 py-1.5 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 font-medium transition-colors";
export const BTN_DANGER =
  "px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50";
export const BTN_SUCCESS =
  "px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50";
export const SUBTEXT = "text-gray-500 dark:text-gray-400";
export const TEXT = "text-gray-900 dark:text-gray-100";
