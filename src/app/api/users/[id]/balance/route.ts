// Users — manual balance adjust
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
    const u = await db.user.findUnique({ where: { id } });
    if (!u) return errorResponse("User not found", 404);

    const body = await req.json();
    const { action, amount, reason } = body || {};

    if (action !== "add" && action !== "deduct") {
      return errorResponse("Action must be 'add' or 'deduct'", 400);
    }
    const amt = Number(amount);
    if (!amt || amt <= 0) {
      return errorResponse("Amount must be a positive number", 400);
    }

    const signedAmount = action === "add" ? amt : -amt;

    const updated = await db.$transaction(async (tx) => {
      const freshUser = await tx.user.findUnique({ where: { id } });
      if (!freshUser) throw new Error("User not found");
      if (action === "deduct" && freshUser.balance < amt) {
        throw new Error("User has insufficient balance");
      }
      const upd = await tx.user.update({
        where: { id },
        data: { balance: { increment: signedAmount } },
      });
      await tx.transaction.create({
        data: {
          userId: id,
          type: "manual_adjust",
          method: "system",
          amount: signedAmount,
          status: "approved",
          reason: reason
            ? String(reason)
            : `Manual ${action} by admin`,
          approvedBy: admin.id,
          approvedAt: new Date(),
        },
      });
      return upd;
    });

    await logAdminAction(
      admin,
      "user_balance_adjust",
      "user",
      id,
      `${action === "add" ? "Added" : "Deducted"} ৳${amt} ${reason ? `— ${reason}` : ""}`
    );

    return json({
      balance: updated.balance,
      transaction: {
        type: "manual_adjust",
        amount: signedAmount,
        reason: reason || `Manual ${action} by admin`,
      },
    });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 400);
  }
}
