// Tournaments — cancel & refund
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
    const t = await db.tournament.findUnique({ where: { id } });
    if (!t) return errorResponse("Tournament not found", 404);

    await db.$transaction(async (tx) => {
      const regs = await tx.registration.findMany({
        where: { tournamentId: id },
      });
      for (const reg of regs) {
        await tx.user.update({
          where: { id: reg.userId },
          data: { balance: { increment: t.entryFee } },
        });
        await tx.transaction.create({
          data: {
            userId: reg.userId,
            type: "manual_adjust",
            method: "system",
            amount: t.entryFee,
            status: "approved",
            reason: `Refund: tournament ${t.name} cancelled`,
            approvedBy: "system",
            approvedAt: new Date(),
          },
        });
      }
      await tx.registration.deleteMany({ where: { tournamentId: id } });
      await tx.tournament.update({
        where: { id },
        data: { status: "cancelled", filledSlots: 0 },
      });
    });

    await logAdminAction(
      admin,
      "tournament_cancel",
      "tournament",
      t.id,
      `Cancelled ${t.name} and refunded ${t.entryFee} to all registered players`
    );

    return json({ success: true });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}
