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

export const NAVY = "#0B0D55";
export const BLUE = "#00518E";
export const GREEN = "#16A34A";
export const AMBER = "#D97706";
export const RED = "#DC2626";
export const GOLD = "#D4A017";
