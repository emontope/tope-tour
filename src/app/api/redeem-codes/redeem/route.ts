// Redeem codes — redeem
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
    const { code } = body || {};
    if (!code) return errorResponse("Code is required", 400);

    const codeStr = String(code).trim();

    const result = await db.$transaction(async (tx) => {
      const rc = await tx.redeemCode.findUnique({
        where: { code: codeStr },
      });
      if (!rc) throw new Error("Invalid code");
      if (!rc.active) throw new Error("Invalid code");

      // Check expiry
      if (rc.expiry && rc.expiry < new Date()) {
        throw new Error("Code expired");
      }

      // Check usage limit
      if (rc.usageLimit > 0 && rc.usedCount >= rc.usageLimit) {
        throw new Error("Code expired");
      }

      // Check VIP-only
      if (rc.vipOnly) {
        const fresh = await tx.user.findUnique({ where: { id: user.id } });
        if (!fresh) throw new Error("User not found");
        const pro = fresh.proStatus;
        // Pro/Max subscription must be active (not expired)
        const isProActive =
          (pro === "pro" || pro === "max") &&
          fresh.proExpiry &&
          fresh.proExpiry > new Date();
        if (!isProActive) {
          throw new Error("VIP only — upgrade to Pro/Max");
        }
      }

      // Check if already used by this user
      const usage = await tx.redeemUsage.findUnique({
        where: {
          codeId_userId: { codeId: rc.id, userId: user.id },
        },
      });
      if (usage) throw new Error("Code already used");

      // Create usage record
      await tx.redeemUsage.create({
        data: { codeId: rc.id, userId: user.id },
      });

      // Increment usedCount
      await tx.redeemCode.update({
        where: { id: rc.id },
        data: { usedCount: { increment: 1 } },
      });

      // Add reward to balance
      const updated = await tx.user.update({
        where: { id: user.id },
        data: { balance: { increment: rc.reward } },
      });

      // Create transaction record
      await tx.transaction.create({
        data: {
          userId: user.id,
          type: "redeem",
          method: "system",
          amount: rc.reward,
          status: "approved",
          reason: `Redeemed code ${rc.code}`,
          approvedBy: "system",
          approvedAt: new Date(),
        },
      });

      return { balance: updated.balance, reward: rc.reward };
    });

    return json({
      success: true,
      reward: result.reward,
      balance: result.balance,
    });
  } catch (e: any) {
    const msg = e?.message || "Failed to redeem";
    if (
      msg === "Invalid code" ||
      msg === "Code already used" ||
      msg === "Code expired" ||
      msg === "VIP only — upgrade to Pro/Max"
    ) {
      return errorResponse(msg, 400);
    }
    return errorResponse(msg, 500);
  }
}
