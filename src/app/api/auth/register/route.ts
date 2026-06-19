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
    const { email, password, phone, referralCode } = body || {};

    // Only email + password are required. Name and username are auto-generated from email.
    if (!email || !password) {
      return errorResponse("Email and password are required", 400);
    }
    if (String(password).length < 6) {
      return errorResponse("Password must be at least 6 characters", 400);
    }

    const emailLc = String(email).trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(emailLc)) {
      return errorResponse("Invalid email format", 400);
    }

    // Auto-generate username from email (e.g., "john.doe@example.com" → "john_doe")
    // Ensure it matches the [a-z0-9_] pattern and is unique.
    let baseUsername = emailLc
      .split("@")[0]
      .replace(/[^a-z0-9_]/g, "_")
      .replace(/_+/g, "_")
      .replace(/^_|_$/g, "")
      .slice(0, 18);
    if (baseUsername.length < 3) baseUsername = "user_" + Date.now().toString(36).slice(-4);

    let usernameLc = baseUsername;
    let suffix = 1;
    while (await db.user.findUnique({ where: { username: usernameLc } })) {
      usernameLc = `${baseUsername}_${suffix}`;
      suffix++;
      if (suffix > 999) break;
    }

    // Auto-generate display name from email prefix
    const displayName = body.name?.trim() || emailLc.split("@")[0].replace(/[._]/g, " ").replace(/\b\w/g, (c: string) => c.toUpperCase());

    // Check if email already registered
    const exists = await db.user.findUnique({
      where: { email: emailLc },
      select: { id: true, email: true },
    });
    if (exists) {
      return errorResponse("Email already registered", 400);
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
        name: displayName,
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
