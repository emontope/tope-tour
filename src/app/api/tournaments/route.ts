// Tournaments — list & create
import { db } from "@/lib/db";
import {
  getUserFromRequest,
  requireAdmin,
  json,
  errorResponse,
  logAdminAction,
  emitSocketEvent,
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
    // Room credentials: only exposed to users who joined this tournament
    // Non-joined users only see whether the room is published (boolean), not the actual ID/password
    roomId: registered ? t.roomId : null,
    roomPassword: registered ? t.roomPassword : null,
    roomRevealed: t.roomRevealed,
    bannerUrl: t.bannerUrl,
    createdBy: t.createdBy,
    createdAt: t.createdAt.toISOString(),
    registered,
  };
}

export async function GET(req: Request) {
  try {
    const tournaments = await db.tournament.findMany({
      orderBy: { startDate: "asc" },
    });

    // If user is logged in, include registered flag
    const user = await getUserFromRequest(req);
    let registeredIds = new Set<string>();
    if (user) {
      const regs = await db.registration.findMany({
        where: { userId: user.id },
        select: { tournamentId: true },
      });
      registeredIds = new Set(regs.map((r) => r.tournamentId));
    }

    const result = tournaments.map((t) =>
      serializeTournament(t, registeredIds.has(t.id))
    );
    return json({ tournaments: result });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}

export async function POST(req: Request) {
  try {
    const admin = await requireAdmin(req);
    if (!admin) return errorResponse("Admin access required", 403);

    const body = await req.json();
    const {
      name,
      description,
      type,
      map,
      startDate,
      prizePool,
      entryFee,
      totalSlots,
      bannerUrl,
      roomId,
      roomPassword,
      status,
    } = body || {};

    if (!name || !type || !map || !startDate || !totalSlots) {
      return errorResponse("Missing required fields", 400);
    }

    const t = await db.tournament.create({
      data: {
        name: String(name),
        description: description ? String(description) : null,
        type: String(type),
        map: String(map),
        startDate: new Date(startDate),
        prizePool: Number(prizePool) || 0,
        entryFee: Number(entryFee) || 0,
        totalSlots: Number(totalSlots),
        filledSlots: 0,
        status: status || "upcoming",
        roomId: roomId ? String(roomId) : null,
        roomPassword: roomPassword ? String(roomPassword) : null,
        roomRevealed: false,
        bannerUrl: bannerUrl ? String(bannerUrl) : null,
        createdBy: admin.id,
      },
    });

    await logAdminAction(
      admin,
      "tournament_create",
      "tournament",
      t.id,
      `Created tournament ${t.name}`
    );

    // Emit real-time event: new tournament created
    await emitSocketEvent("tournament_created", serializeTournament(t));

    return json({ tournament: serializeTournament(t) }, 201);
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}
