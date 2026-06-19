// Tournaments — kick player
import { db } from "@/lib/db";
import {
  requireAdmin,
  json,
  errorResponse,
  logAdminAction,
} from "@/lib/server-utils";

export async function DELETE(
  req: Request,
  {
    params,
  }: {
    params: Promise<{ id: string; userId: string }>;
  }
) {
  try {
    const admin = await requireAdmin(req);
    if (!admin) return errorResponse("Admin access required", 403);

    const { id, userId } = await params;
    const t = await db.tournament.findUnique({ where: { id } });
    if (!t) return errorResponse("Tournament not found", 404);

    const reg = await db.registration.findUnique({
      where: {
        userId_tournamentId: { userId, tournamentId: id },
      },
    });
    if (!reg) return errorResponse("Registration not found", 404);

    await db.$transaction(async (tx) => {
      await tx.registration.delete({
        where: { userId_tournamentId: { userId, tournamentId: id } },
      });
      await tx.tournament.update({
        where: { id },
        data: { filledSlots: { decrement: 1 } },
      });
      // Refund entryFee
      await tx.user.update({
        where: { id: userId },
        data: { balance: { increment: t.entryFee } },
      });
      await tx.transaction.create({
        data: {
          userId,
          type: "manual_adjust",
          method: "system",
          amount: t.entryFee,
          status: "approved",
          reason: `Refund: kicked from ${t.name}`,
          approvedBy: admin.id,
          approvedAt: new Date(),
        },
      });
    });

    await logAdminAction(
      admin,
      "tournament_kick_player",
      "tournament",
      t.id,
      `Kicked user ${userId} from ${t.name} and refunded ৳${t.entryFee}`
    );

    return json({ success: true });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}
