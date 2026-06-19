// Tope Tour — server-side helpers

import { db } from "./db";
import type { SafeUser, Settings } from "./types";
import crypto from "crypto";

// Simple password hashing (NOT for production — demo only)
export function hashPassword(password: string): string {
  return crypto
    .createHash("sha256")
    .update(password + "::tope-tour-salt")
    .digest("hex");
}

export function verifyPassword(password: string, hash: string): boolean {
  return hashPassword(password) === hash;
}

// Generate Tope Tour ID: TT-XXXXXX
export function generateTTID(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let id = "TT-";
  for (let i = 0; i < 6; i++) {
    id += chars[Math.floor(Math.random() * chars.length)];
  }
  return id;
}

// Sanitize user for client
export function toSafeUser(u: any): SafeUser {
  return {
    id: u.id,
    ttid: u.ttid,
    name: u.name,
    username: u.username,
    email: u.email,
    phone: u.phone,
    balance: u.balance,
    proStatus: u.proStatus,
    proExpiry: u.proExpiry ? u.proExpiry.toISOString() : null,
    language: u.language,
    theme: u.theme,
    darkMode: u.darkMode,
    avatarUrl: u.avatarUrl,
    joinedDate: u.joinedDate.toISOString(),
    banned: u.banned,
    banReason: u.banReason,
    role: u.role,
    totalMatches: u.totalMatches,
    totalScore: u.totalScore,
  };
}

// Generate a session token (demo — not secure)
export function generateToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

// Session store (in-memory, demo only)
const sessions = new Map<string, string>(); // token -> userId

export function createSession(userId: string): string {
  const token = generateToken();
  sessions.set(token, userId);
  return token;
}

export function destroySession(token: string): void {
  sessions.delete(token);
}

export async function getUserFromRequest(req: Request): Promise<SafeUser | null> {
  const auth = req.headers.get("authorization");
  if (!auth) return null;
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : auth;
  const userId = sessions.get(token);
  if (!userId) return null;
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user || user.banned) return null;
  return toSafeUser(user);
}

export async function getRawUserFromRequest(
  req: Request
): Promise<any | null> {
  const auth = req.headers.get("authorization");
  if (!auth) return null;
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : auth;
  const userId = sessions.get(token);
  if (!userId) return null;
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user) return null;
  return user;
}

export async function requireAdmin(req: Request): Promise<any | null> {
  const user = await getRawUserFromRequest(req);
  if (!user) return null;
  if (!["moderator", "admin", "superadmin"].includes(user.role)) return null;
  return user;
}

export async function requireSuperadmin(req: Request): Promise<any | null> {
  const user = await getRawUserFromRequest(req);
  if (!user || user.role !== "superadmin") return null;
  return user;
}

// Standard JSON response helper
export function json(data: any, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export function errorResponse(message: string, status = 400) {
  return json({ error: message }, status);
}

// Get settings (cached read from DB)
let _settingsCache: Settings | null = null;
export async function getSettings(): Promise<Settings> {
  if (_settingsCache) return _settingsCache;
  const rows = await db.setting.findMany();
  const map: Record<string, string> = {};
  for (const r of rows) map[r.id] = r.value;

  const settings: Settings = {
    bkashNumber: map["bkashNumber"] || "01812345678",
    nagadNumber: map["nagadNumber"] || "01987654321",
    telegramUrl: map["telegramUrl"] || "https://t.me/topetour",
    facebookUrl: map["facebookUrl"] || "https://fb.com/topetour",
    minDeposit: parseInt(map["minDeposit"] || "20"),
    minWithdraw: parseInt(map["minWithdraw"] || "50"),
    maintenanceMode: map["maintenanceMode"] === "true",
    maintenanceMessage: map["maintenanceMessage"] || "",
    announcement: map["announcement"] || "",
    announcementActive: map["announcementActive"] === "true",
  };
  _settingsCache = settings;
  return settings;
}

export function invalidateSettingsCache() {
  _settingsCache = null;
}

export async function saveSetting(id: string, value: string) {
  await db.setting.upsert({
    where: { id },
    update: { value },
    create: { id, value },
  });
  invalidateSettingsCache();
}

// Log admin action
export async function logAdminAction(
  admin: any,
  action: string,
  targetType: string | null = null,
  targetId: string | null = null,
  details: string | null = null
) {
  await db.adminLog.create({
    data: {
      adminId: admin.id,
      adminName: admin.name,
      action,
      targetType,
      targetId,
      details,
    },
  });
}

// Exchange rate ৳ → $ (demo)
export const USD_RATE = 80; // ৳80 = $1

export function takaToUSD(taka: number): number {
  return Math.round((taka / USD_RATE) * 100) / 100;
}
