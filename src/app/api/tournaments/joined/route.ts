// Tournaments — get current user's joined matches (with room access)
// Security: only joined users can see room credentials
import { db } from "@/lib/db";
import {
  getUserFromRequest,
  json,
  errorResponse,
} from "@/lib/server-utils";

export async function GET(req: Request) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) return errorResponse("Unauthorized", 401);

    // Find all registrations for this user, include tournament + result
    const registrations = await db.registration.findMany({
      where: { userId: user.id },
      include: {
        tournament: true,
      },
      orderBy: { tournament: { startDate: "asc" } },
    });

    const joinedMatches = registrations.map((r) => ({
      registrationId: r.id,
      joinedAt: r.createdAt.toISOString(),
      result: r.result,
      kills: r.kills,
      position: r.position,
      points: r.points,
      // Tournament details
      id: r.tournament.id,
      name: r.tournament.name,
      description: r.tournament.description,
      type: r.tournament.type,
      map: r.tournament.map,
      startDate: r.tournament.startDate.toISOString(),
      prizePool: r.tournament.prizePool,
      entryFee: r.tournament.entryFee,
      totalSlots: r.tournament.totalSlots,
      filledSlots: r.tournament.filledSlots,
      status: r.tournament.status,
      bannerUrl: r.tournament.bannerUrl,
      // Room access — only exposed to joined users
      roomId: r.tournament.roomId,
      roomPassword: r.tournament.roomPassword,
      roomRevealed: r.tournament.roomRevealed,
    }));

    return json({ joinedMatches });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}
