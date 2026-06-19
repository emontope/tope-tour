// Transactions — approve
import { db } from "@/lib/db";
import {
  requireAdmin,
  json,
  errorResponse,
  logAdminAction,
} from "@/lib/server-utils";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin(req);
    if (!admin) return errorResponse("Admin access required", 403);

    const { id } = await params;
    const tx = await db.transaction.findUnique({ where: { id } });
    if (!tx) return errorResponse("Transaction not found", 404);
    if (tx.status !== "pending") {
      return errorResponse(`Transaction already ${tx.status}`, 400);
    }

    if (tx.type === "deposit") {
      const credit = tx.amount + tx.promoBonus;
      await db.$transaction(async (t) => {
        await t.user.update({
          where: { id: tx.userId },
          data: { balance: { increment: credit } },
        });
        await t.transaction.update({
          where: { id },
          data: {
            status: "approved",
            approvedBy: admin.id,
            approvedAt: new Date(),
          },
        });
        // Increment promo usage
        if (tx.promoCode) {
          await t.promoCode.updateMany({
            where: { code: tx.promoCode },
            data: { usedCount: { increment: 1 } },
          });
        }
      });
    } else if (tx.type === "withdraw") {
      const fresh = await db.user.findUnique({ where: { id: tx.userId } });
      if (!fresh) return errorResponse("User not found", 404);
      if (fresh.balance < tx.amount) {
        return errorResponse(
          "User has insufficient balance for withdrawal",
          400
        );
      }
      await db.$transaction(async (t) => {
        await t.user.update({
          where: { id: tx.userId },
          data: { balance: { decrement: tx.amount } },
        });
        await t.transaction.update({
          where: { id },
          data: {
            status: "approved",
            approvedBy: admin.id,
            approvedAt: new Date(),
          },
        });
      });
    } else {
      // manual_adjust / subscription / redeem — just approve
      await db.transaction.update({
        where: { id },
        data: {
          status: "approved",
          approvedBy: admin.id,
          approvedAt: new Date(),
        },
      });
    }

    await logAdminAction(
      admin,
      "transaction_approve",
      "transaction",
      id,
      `Approved ${tx.type} of ৳${tx.amount} for user ${tx.userId}`
    );

    const updated = await db.transaction.findUnique({ where: { id } });
    return json({ transaction: updated });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}
