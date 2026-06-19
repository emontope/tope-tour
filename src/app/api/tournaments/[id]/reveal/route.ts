// Tournaments — reveal room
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

    const updated = await db.tournament.update({
      where: { id },
      data: { roomRevealed: true, status: "active" },
    });

    await logAdminAction(
      admin,
      "tournament_reveal_room",
      "tournament",
      t.id,
      `Revealed room for ${t.name}`
    );

    return json({
      tournament: {
        id: updated.id,
        roomRevealed: updated.roomRevealed,
        status: updated.status,
        roomId: updated.roomId,
        roomPassword: updated.roomPassword,
      },
    });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}
