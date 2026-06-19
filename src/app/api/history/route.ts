// History — current user matches & transactions
import { db } from "@/lib/db";
import {
  getUserFromRequest,
  json,
  errorResponse,
} from "@/lib/server-utils";

export async function GET(req: Request) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) return errorResponse("Authentication required", 401);

    const [registrations, transactions] = await Promise.all([
      db.registration.findMany({
        where: { userId: user.id },
        include: {
          tournament: {
            select: {
              id: true,
              name: true,
              type: true,
              map: true,
              startDate: true,
              status: true,
              prizePool: true,
              roomRevealed: true,
              roomId: true,
              roomPassword: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      db.transaction.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    const matches = registrations.map((r) => ({
      id: r.id,
      tournamentId: r.tournamentId,
      tournamentName: r.tournament.name,
      tournamentType: r.tournament.type,
      map: r.tournament.map,
      startDate: r.tournament.startDate.toISOString(),
      status: r.tournament.status,
      prizePool: r.tournament.prizePool,
      roomRevealed: r.tournament.roomRevealed,
      roomId: r.tournament.roomRevealed ? r.tournament.roomId : null,
      roomPassword: r.tournament.roomRevealed
        ? r.tournament.roomPassword
        : null,
      result: r.result,
      kills: r.kills,
      position: r.position,
      prizeWon: r.prizeWon,
      createdAt: r.createdAt.toISOString(),
    }));

    const txs = transactions.map((t) => ({
      id: t.id,
      type: t.type,
      method: t.method,
      amount: t.amount,
      txId: t.txId,
      withdrawNumber: t.withdrawNumber,
      status: t.status,
      reason: t.reason,
      promoCode: t.promoCode,
      promoBonus: t.promoBonus,
      createdAt: t.createdAt.toISOString(),
      approvedAt: t.approvedAt ? t.approvedAt.toISOString() : null,
    }));

    return json({ matches, transactions: txs });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}
