// Tope Tour — server-side helpers (production: JWT + bcrypt)

import { db } from "./db";
import type { SafeUser, Settings } from "./types";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

// ====== JWT CONFIG ======
const JWT_SECRET =
  process.env.JWT_SECRET || "tope-tour-jwt-secret-change-in-production-2024";
const JWT_EXPIRES_IN = "30d"; // token valid for 30 days

// ====== PASSWORD HASHING (bcrypt) ======
export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, 10);
}

export function verifyPassword(password: string, hash: string): boolean {
  // Detect legacy SHA-256 hashes (64 hex chars) and migrate to bcrypt
  if (hash.length === 64 && /^[a-f0-9]{64}$/.test(hash)) {
    const legacyHash = crypto
      .createHash("sha256")
      .update(password + "::tope-tour-salt")
      .digest("hex");
    if (legacyHash === hash) {
      return true; // password correct — caller should re-hash with bcrypt
    }
    return false;
  }
  return bcrypt.compareSync(password, hash);
}

// Check if a hash needs migration from SHA-256 to bcrypt
export function needsRehash(hash: string): boolean {
  return hash.length === 64 && /^[a-f0-9]{64}$/.test(hash);
}

// ====== ID GENERATORS ======
// Generate Tope Tour ID: TT-XXXXXX
export function generateTTID(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let id = "TT-";
  for (let i = 0; i < 6; i++) {
    id += chars[Math.floor(Math.random() * chars.length)];
  }
  return id;
}

// Generate unique referral code: REF-XXXXXXXX
export function generateReferralCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "REF-";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

// ====== USER SERIALIZATION ======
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
    referralCode: u.referralCode,
    referredByCode: u.referredByCode,
  };
}

// ====== JWT SESSION MANAGEMENT (stateless — no in-memory storage) ======
export function createSession(userId: string): string {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

// Stateless logout — client simply discards the token.
// (For token revocation, add a blocklist model in the future.)
export function destroySession(_token: string): void {
  // no-op: JWT is stateless. Client removes token from storage.
}

export function verifyToken(token: string): { userId: string } | null {
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { userId: string };
    return payload;
  } catch {
    return null;
  }
}

export async function getUserFromRequest(
  req: Request
): Promise<SafeUser | null> {
  const userId = getUserIdFromRequest(req);
  if (!userId) return null;
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user || user.banned) return null;
  return toSafeUser(user);
}

export async function getRawUserFromRequest(
  req: Request
): Promise<any | null> {
  const userId = getUserIdFromRequest(req);
  if (!userId) return null;
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user) return null;
  return user;
}

function getUserIdFromRequest(req: Request): string | null {
  const auth = req.headers.get("authorization");
  if (!auth) return null;
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : auth;
  const payload = verifyToken(token);
  if (!payload) return null;
  return payload.userId;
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

// ====== RATE LIMITING (simple in-memory per-IP) ======
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

/**
 * Check rate limit for a given key (usually IP + action).
 * Returns true if allowed, false if rate limited.
 * @param key e.g. "login:1.2.3.4"
 * @param maxRequests max requests in window
 * @param windowMs window in milliseconds
 */
export function rateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(key);
  if (!entry || entry.resetAt < now) {
    rateLimitMap.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) return false;
  entry.count++;
  return true;
}

// Get client IP from request (handles proxies)
export function getClientIP(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  const realIP = req.headers.get("x-real-ip");
  if (realIP) return realIP;
  return "unknown";
}

// ====== JSON RESPONSE HELPERS ======
export function json(data: any, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export function errorResponse(message: string, status = 400) {
  return json({ error: message }, status);
}

// ====== SETTINGS (cached) ======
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
    proPrice: parseInt(map["proPrice"] || "500"),
    maxPrice: parseInt(map["maxPrice"] || "1000"),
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

// ====== ADMIN LOGGING ======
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

// ====== REALTIME EMITTER (calls Socket.io mini-service) ======
// The Socket.io server runs as a separate mini-service on port 3001.
// API routes call this to broadcast events to all connected clients.
const REALTIME_URL = "http://localhost:3001/emit";

export async function emitSocketEvent(event: string, data: any): Promise<void> {
  try {
    await fetch(REALTIME_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event, data }),
    });
  } catch {
    // non-blocking: if realtime service is down, app still works
  }
}

// ====== CURRENCY ======
export const USD_RATE = 80; // ৳80 = $1

export function takaToUSD(taka: number): number {
  return Math.round((taka / USD_RATE) * 100) / 100;
}
