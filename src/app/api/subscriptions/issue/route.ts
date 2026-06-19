// Subscriptions — manual issue (admin)
import { db } from "@/lib/db";
import {
  requireAdmin,
  json,
  errorResponse,
  logAdminAction,
} from "@/lib/server-utils";

function serializeSub(s: any) {
  return {
    id: s.id,
    userId: s.userId,
    plan: s.plan,
    purchaseDate: s.purchaseDate.toISOString(),
    expiryDate: s.expiryDate.toISOString(),
    paymentMethod: s.paymentMethod,
    transactionId: s.transactionId,
    active: s.active,
    amount: s.amount,
  };
}

export async function POST(req: Request) {
  try {
    const admin = await requireAdmin(req);
    if (!admin) return errorResponse("Admin access required", 403);

    const body = await req.json();
    const { userId, plan, expiryDate } = body || {};

    if (!userId || !plan || !expiryDate) {
      return errorResponse("userId, plan and expiryDate are required", 400);
    }
    if (!["pro", "max"].includes(plan)) {
      return errorResponse("Invalid plan", 400);
    }

    const target = await db.user.findUnique({ where: { id: String(userId) } });
    if (!target) return errorResponse("User not found", 404);

    const now = new Date();
    const expiry = new Date(expiryDate);

    const result = await db.$transaction(async (tx) => {
      await tx.subscription.updateMany({
        where: { userId: target.id, active: true },
        data: { active: false },
      });
      const sub = await tx.subscription.create({
        data: {
          userId: target.id,
          plan,
          purchaseDate: now,
          expiryDate: expiry,
          active: true,
          amount: 0,
        },
      });
      await tx.user.update({
        where: { id: target.id },
        data: { proStatus: plan, proExpiry: expiry },
      });
      return sub;
    });

    await logAdminAction(
      admin,
      "subscription_issue",
      "subscription",
      result.id,
      `Manually issued ${plan} subscription to ${target.username} until ${expiry.toISOString()}`
    );

    return json({ subscription: serializeSub(result) }, 201);
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}
