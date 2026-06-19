// Tournaments — list registered players
import { db } from "@/lib/db";
import {
  requireAdmin,
  json,
  errorResponse,
} from "@/lib/server-utils";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin(req);
    if (!admin) return errorResponse("Admin access required", 403);

    const { id } = await params;
    const t = await db.tournament.findUnique({ where: { id } });
    if (!t) return errorResponse("Tournament not found", 404);

    const regs = await db.registration.findMany({
      where: { tournamentId: id },
      include: {
        user: {
          select: {
            id: true,
            ttid: true,
            name: true,
            username: true,
            email: true,
            phone: true,
            proStatus: true,
            avatarUrl: true,
          },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    const players = regs.map((r) => ({
      id: r.id,
      userId: r.userId,
      tournamentId: r.tournamentId,
      result: r.result,
      prizeWon: r.prizeWon,
      kills: r.kills,
      position: r.position,
      createdAt: r.createdAt.toISOString(),
      user: r.user,
    }));

    return json({ players, count: players.length, filledSlots: t.filledSlots });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}
