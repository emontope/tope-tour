// Auth — register (JWT + bcrypt + referral system + rate limiting)
import { db } from "@/lib/db";
import {
  hashPassword,
  generateTTID,
  generateReferralCode,
  createSession,
  toSafeUser,
  json,
  errorResponse,
  rateLimit,
  getClientIP,
} from "@/lib/server-utils";

export async function POST(req: Request) {
  try {
    // Rate limit: 5 registrations per 10 minutes per IP
    const ip = getClientIP(req);
    if (!rateLimit(`register:${ip}`, 5, 600_000)) {
      return errorResponse("Too many registrations. Please wait.", 429);
    }

    const body = await req.json();
    const { name, username, email, password, phone, referralCode } = body || {};

    if (!name || !username || !email || !password) {
      return errorResponse("Missing required fields", 400);
    }
    if (String(password).length < 6) {
      return errorResponse("Password must be at least 6 characters", 400);
    }

    const emailLc = String(email).trim().toLowerCase();
    const usernameLc = String(username).trim().toLowerCase();

    // Validate format
    if (!/^[a-z0-9_]{3,20}$/.test(usernameLc)) {
      return errorResponse(
        "Username must be 3-20 chars (a-z, 0-9, _)",
        400
      );
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(emailLc)) {
      return errorResponse("Invalid email format", 400);
    }

    const exists = await db.user.findFirst({
      where: {
        OR: [{ email: emailLc }, { username: usernameLc }],
      },
      select: { id: true, email: true, username: true },
    });
    if (exists) {
      if (exists.email === emailLc) {
        return errorResponse("Email already registered", 400);
      }
      return errorResponse("Username already taken", 400);
    }

    // Generate unique TTID
    let ttid = generateTTID();
    while (await db.user.findUnique({ where: { ttid } })) {
      ttid = generateTTID();
    }

    // Generate unique referral code for the new user
    let newReferralCode = generateReferralCode();
    while (await db.user.findUnique({ where: { referralCode: newReferralCode } })) {
      newReferralCode = generateReferralCode();
    }

    // Validate referral code if provided
    let referrerId: string | null = null;
    let referredByCode: string | null = null;
    if (referralCode) {
      const referrer = await db.user.findUnique({
        where: { referralCode: String(referralCode).trim().toUpperCase() },
      });
      if (referrer) {
        referrerId = referrer.id;
        referredByCode = referrer.referralCode;
      }
      // If code is invalid, we silently ignore it (don't block registration)
    }

    // Create user (with referral info)
    const user = await db.user.create({
      data: {
        ttid,
        name: String(name).trim(),
        username: usernameLc,
        email: emailLc,
        phone: phone ? String(phone).trim() : null,
        passwordHash: hashPassword(password),
        balance: 0,
        proStatus: "free",
        role: "player",
        language: "en",
        theme: "default",
        darkMode: false,
        referralCode: newReferralCode,
        referredByCode,
      },
    });

    // Create referral relationship record
    if (referrerId) {
      await db.referral.create({
        data: {
          referrerId,
          referredUserId: user.id,
          referralCode: referredByCode!,
          rewardGiven: false, // placeholder — admin can trigger reward later
        },
      });
    }

    const token = createSession(user.id);
    return json({ user: toSafeUser(user), token }, 201);
  } catch (e: any) {
    return errorResponse(e?.message || "Registration failed", 500);
  }
}
