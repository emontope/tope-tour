// Admin — stats
import { db } from "@/lib/db";
import {
  requireAdmin,
  json,
  errorResponse,
} from "@/lib/server-utils";

export async function GET(req: Request) {
  try {
    const admin = await requireAdmin(req);
    if (!admin) return errorResponse("Admin access required", 403);

    const [
      totalUsers,
      activeTournaments,
      pendingDeposits,
      pendingWithdrawals,
      approvedDepositsAgg,
      approvedWithdrawalsAgg,
    ] = await Promise.all([
      db.user.count(),
      db.tournament.count({
        where: { status: { in: ["upcoming", "active"] } },
      }),
      db.transaction.count({
        where: { type: "deposit", status: "pending" },
      }),
      db.transaction.count({
        where: { type: "withdraw", status: "pending" },
      }),
      db.transaction.aggregate({
        where: { type: "deposit", status: "approved" },
        _sum: { amount: true },
      }),
      db.transaction.aggregate({
        where: { type: "withdraw", status: "approved" },
        _sum: { amount: true },
      }),
    ]);

    const totalRevenue =
      (approvedDepositsAgg._sum.amount || 0) -
      (approvedWithdrawalsAgg._sum.amount || 0);

    return json({
      totalUsers,
      activeTournaments,
      pendingDeposits,
      pendingWithdrawals,
      totalRevenue,
    });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}
