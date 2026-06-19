// Promo codes — validate (auth)
import { db } from "@/lib/db";
import {
  getUserFromRequest,
  json,
  errorResponse,
} from "@/lib/server-utils";

export async function POST(req: Request) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) return errorResponse("Authentication required", 401);

    const body = await req.json();
    const { code, amount } = body || {};
    if (!code) return errorResponse("Code is required", 400);

    const pc = await db.promoCode.findUnique({
      where: { code: String(code).trim() },
    });

    if (!pc) {
      return json({ valid: false, bonus: 0, message: "Invalid code" });
    }

    const now = new Date();
    const valid =
      pc.active &&
      pc.validFrom <= now &&
      pc.validTo >= now &&
      (pc.usageLimit === 0 || pc.usedCount < pc.usageLimit);

    if (!valid) {
      return json({
        valid: false,
        bonus: 0,
        message: "Code expired or inactive",
      });
    }

    const amt = amount ? Number(amount) : 0;
    const bonus =
      pc.discountType === "percentage"
        ? Math.round((amt * pc.amount) / 100)
        : pc.amount;

    return json({
      valid: true,
      bonus,
      message: `Code valid — bonus ৳${bonus}`,
      discountType: pc.discountType,
      amount: pc.amount,
    });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}
