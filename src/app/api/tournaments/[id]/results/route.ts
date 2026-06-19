// Tournament — submit match results (admin only)
// Admin inputs per-player kills + placement, system calculates points,
// updates Registration + User.totalScore, emits socket events.
import { db } from "@/lib/db";
import {
  requireAdmin,
  json,
  errorResponse,
  logAdminAction,
  emitSocketEvent,
} from "@/lib/server-utils";

// ====== POINT CALCULATION ======
// Kill points: 10 per kill
const KILL_POINTS = 10;

// Placement points: 1st=50, 2nd=40, 3rd=35, 4th=30, 5-10=20, 11-20=10, 21+=5
function placementPoints(position: number): number {
  if (position === 1) return 50;
  if (position === 2) return 40;
  if (position === 3) return 35;
  if (position === 4) return 30;
  if (position >= 5 && position <= 10) return 20;
  if (position >= 11 && position <= 20) return 10;
  return 5;
}

function calcPoints(kills: number, position: number): number {
  return kills * KILL_POINTS + placementPoints(position);
}

interface ResultInput {
  userId: string;
  kills: number;
  position: number;
  prizeWon?: number;
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin(req);
    if (!admin) return errorResponse("Unauthorized", 401);

    const { id: tournamentId } = await params;
    const body = await req.json();
    const { results } = body || {};

    if (!Array.isArray(results) || results.length === 0) {
      return errorResponse("Results array is required", 400);
    }

    // Validate tournament exists
    const tournament = await db.tournament.findUnique({
      where: { id: tournamentId },
    });
    if (!tournament) {
      return errorResponse("Tournament not found", 404);
    }

    // Validate each result entry
    const seenUsers = new Set<string>();
    for (const r of results as ResultInput[]) {
      if (!r.userId || typeof r.kills !== "number" || typeof r.position !== "number") {
        return errorResponse(
          "Each result needs userId, kills (number), position (number)",
          400
        );
      }
      if (r.kills < 0 || r.position < 1) {
        return errorResponse("Kills must be >= 0, position must be >= 1", 400);
      }
      if (seenUsers.has(r.userId)) {
        return errorResponse(
          `Duplicate result for user ${r.userId} — no duplicate entries allowed`,
          400
        );
      }
      seenUsers.add(r.userId);
    }

    // Use a transaction to update all registrations + user scores atomically
    const updated = await db.$transaction(async (tx) => {
      const updates: any[] = [];

      for (const r of results as ResultInput[]) {
        // Find the registration (player must have joined the tournament)
        const reg = await tx.registration.findUnique({
          where: {
            userId_tournamentId: {
              userId: r.userId,
              tournamentId,
            },
          },
        });

        if (!reg) {
          throw new Error(
            `User ${r.userId} is not registered for this tournament`
          );
        }

        // Prevent duplicate result entry (if already entered, block)
        if (reg.resultEntered) {
          throw new Error(
            `Result already entered for user ${r.userId}. Use the edit endpoint to change.`
          );
        }

        const points = calcPoints(r.kills, r.position);
        const result =
          r.position === 1 ? "won" : r.position <= 10 ? "completed" : "eliminated";

        // Update registration with result
        const updatedReg = await tx.registration.update({
          where: { id: reg.id },
          data: {
            kills: r.kills,
            position: r.position,
            points,
            prizeWon: r.prizeWon || 0,
            result,
            resultEntered: true,
          },
        });

        // Update user's totalScore (add points from this match)
        await tx.user.update({
          where: { id: r.userId },
          data: {
            totalScore: { increment: points },
          },
        });

        updates.push({
          userId: r.userId,
          kills: r.kills,
          position: r.position,
          points,
          result,
        });
      }

      // Mark tournament as completed
      await tx.tournament.update({
        where: { id: tournamentId },
        data: { status: "completed" },
      });

      return updates;
    });

    // Log admin action
    await logAdminAction(
      admin,
      `Entered results for tournament ${tournament.name} (${updated.length} players)`,
      "tournament",
      tournamentId,
      JSON.stringify(updated)
    );

    // Emit real-time events: match updated + leaderboard updated
    await emitSocketEvent("match_updated", {
      tournamentId,
      tournamentName: tournament.name,
      results: updated,
    });
    await emitSocketEvent("leaderboard_updated", {
      tournamentId,
      message: "Leaderboard updated with new match results",
    });

    return json({
      success: true,
      tournamentId,
      resultsEntered: updated.length,
      results: updated,
    });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed to submit results", 500);
  }
}

// GET — view existing results for a tournament (admin)
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin(req);
    if (!admin) return errorResponse("Unauthorized", 401);

    const { id: tournamentId } = await params;
    const tournament = await db.tournament.findUnique({
      where: { id: tournamentId },
    });
    if (!tournament) return errorResponse("Tournament not found", 404);

    const registrations = await db.registration.findMany({
      where: { tournamentId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            username: true,
            ttid: true,
            totalScore: true,
          },
        },
      },
      orderBy: { position: "asc" },
    });

    const results = registrations.map((r) => ({
      userId: r.userId,
      name: r.user.name,
      username: r.user.username,
      ttid: r.user.ttid,
      kills: r.kills,
      position: r.position,
      points: r.points,
      prizeWon: r.prizeWon,
      result: r.result,
      resultEntered: r.resultEntered,
    }));

    return json({ tournamentId, tournamentName: tournament.name, results });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed to fetch results", 500);
  }
}
