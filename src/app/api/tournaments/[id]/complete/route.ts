// Tournaments — complete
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
      data: { status: "completed" },
    });

    await logAdminAction(
      admin,
      "tournament_complete",
      "tournament",
      t.id,
      `Marked ${t.name} as completed`
    );

    return json({
      tournament: {
        id: updated.id,
        status: updated.status,
      },
    });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}
