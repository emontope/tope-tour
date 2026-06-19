// Transactions — reject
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

    let body: any = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }
    const reason = body?.reason
      ? `Rejected: ${body.reason}`
      : "Rejected by admin";

    await db.transaction.update({
      where: { id },
      data: {
        status: "rejected",
        reason,
        approvedBy: admin.id,
        approvedAt: new Date(),
      },
    });

    await logAdminAction(
      admin,
      "transaction_reject",
      "transaction",
      id,
      `Rejected ${tx.type} of ৳${tx.amount} for user ${tx.userId}${body?.reason ? ` — ${body.reason}` : ""}`
    );

    const updated = await db.transaction.findUnique({ where: { id } });
    return json({ transaction: updated });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}
