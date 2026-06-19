// Tournaments — get / update / delete by id
import { db } from "@/lib/db";
import {
  getUserFromRequest,
  requireAdmin,
  json,
  errorResponse,
  logAdminAction,
} from "@/lib/server-utils";

function serializeTournament(t: any, registered = false) {
  return {
    id: t.id,
    name: t.name,
    description: t.description,
    type: t.type,
    map: t.map,
    startDate: t.startDate.toISOString(),
    prizePool: t.prizePool,
    entryFee: t.entryFee,
    totalSlots: t.totalSlots,
    filledSlots: t.filledSlots,
    status: t.status,
    roomId: t.roomId,
    roomPassword: t.roomPassword,
    roomRevealed: t.roomRevealed,
    bannerUrl: t.bannerUrl,
    createdBy: t.createdBy,
    createdAt: t.createdAt.toISOString(),
    registered,
  };
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const t = await db.tournament.findUnique({ where: { id } });
    if (!t) return errorResponse("Tournament not found", 404);

    let registered = false;
    const user = await getUserFromRequest(req);
    if (user) {
      const reg = await db.registration.findUnique({
        where: {
          userId_tournamentId: { userId: user.id, tournamentId: id },
        },
      });
      registered = !!reg;
    }
    return json({ tournament: serializeTournament(t, registered) });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin(req);
    if (!admin) return errorResponse("Admin access required", 403);

    const { id } = await params;
    const existing = await db.tournament.findUnique({ where: { id } });
    if (!existing) return errorResponse("Tournament not found", 404);

    const body = await req.json();
    const data: any = {};
    const allowed = [
      "name",
      "description",
      "type",
      "map",
      "prizePool",
      "entryFee",
      "totalSlots",
      "status",
      "roomId",
      "roomPassword",
      "roomRevealed",
      "bannerUrl",
    ];
    for (const k of allowed) {
      if (body[k] !== undefined) {
        if (k === "prizePool" || k === "entryFee" || k === "totalSlots") {
          data[k] = Number(body[k]);
        } else if (k === "roomRevealed") {
          data[k] = Boolean(body[k]);
        } else if (k === "description" || k === "roomId" || k === "roomPassword" || k === "bannerUrl") {
          data[k] = body[k] === null ? null : String(body[k]);
        } else {
          data[k] = String(body[k]);
        }
      }
    }
    if (body.startDate !== undefined) {
      data.startDate = new Date(body.startDate);
    }

    const t = await db.tournament.update({ where: { id }, data });
    await logAdminAction(
      admin,
      "tournament_update",
      "tournament",
      t.id,
      `Updated tournament ${t.name}`
    );
    return json({ tournament: serializeTournament(t) });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin(req);
    if (!admin) return errorResponse("Admin access required", 403);

    const { id } = await params;
    const existing = await db.tournament.findUnique({ where: { id } });
    if (!existing) return errorResponse("Tournament not found", 404);

    await db.tournament.delete({ where: { id } });
    await logAdminAction(
      admin,
      "tournament_delete",
      "tournament",
      id,
      `Deleted tournament ${existing.name}`
    );
    return json({ success: true });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}
