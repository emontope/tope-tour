// Auth — login (JWT + bcrypt + rate limiting + legacy hash migration)
import { db } from "@/lib/db";
import {
  verifyPassword,
  hashPassword,
  needsRehash,
  createSession,
  toSafeUser,
  json,
  errorResponse,
  rateLimit,
  getClientIP,
} from "@/lib/server-utils";

export async function POST(req: Request) {
  try {
    // Rate limit: 10 login attempts per minute per IP
    const ip = getClientIP(req);
    if (!rateLimit(`login:${ip}`, 10, 60_000)) {
      return errorResponse("Too many login attempts. Please wait.", 429);
    }

    const body = await req.json();
    const { emailOrUsername, password } = body || {};

    if (!emailOrUsername || !password) {
      return errorResponse("Email/username and password are required", 400);
    }

    const ident = String(emailOrUsername).trim().toLowerCase();
    const user = await db.user.findFirst({
      where: {
        OR: [{ email: ident }, { username: ident }],
      },
    });

    if (!user) {
      return errorResponse("Invalid credentials", 401);
    }

    if (!verifyPassword(password, user.passwordHash)) {
      return errorResponse("Invalid credentials", 401);
    }

    // Migrate legacy SHA-256 hash to bcrypt on successful login
    if (needsRehash(user.passwordHash)) {
      const newHash = hashPassword(password);
      await db.user.update({
        where: { id: user.id },
        data: { passwordHash: newHash },
      });
    }

    if (user.banned) {
      return errorResponse(
        user.banReason
          ? `Account banned: ${user.banReason}`
          : "Account banned",
        403
      );
    }

    const token = createSession(user.id);
    return json({ user: toSafeUser(user), token });
  } catch (e: any) {
    return errorResponse(e?.message || "Login failed", 500);
  }
}
