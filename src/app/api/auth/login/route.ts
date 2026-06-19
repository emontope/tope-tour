// Auth — login
import { db } from "@/lib/db";
import {
  verifyPassword,
  createSession,
  toSafeUser,
  json,
  errorResponse,
} from "@/lib/server-utils";

export async function POST(req: Request) {
  try {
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
