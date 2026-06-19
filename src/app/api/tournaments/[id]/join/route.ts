// Tournaments — join
import { db } from "@/lib/db";
import {
  getUserFromRequest,
  json,
  errorResponse,
} from "@/lib/server-utils";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) return errorResponse("Authentication required", 401);

    const { id } = await params;

    const result = await db.$transaction(async (tx) => {
      const t = await tx.tournament.findUnique({ where: { id } });
      if (!t) throw new Error("Tournament not found");
      if (t.status === "completed" || t.status === "cancelled") {
        throw new Error("Tournament is not open for registration");
      }
      if (t.filledSlots >= t.totalSlots) {
        throw new Error("Tournament is full");
      }

      // Re-fetch fresh user inside tx
      const fresh = await tx.user.findUnique({ where: { id: user.id } });
      if (!fresh) throw new Error("User not found");
      if (fresh.banned) throw new Error("Account banned");
      if (fresh.balance < t.entryFee) {
        throw new Error(
          `Insufficient balance. Entry fee is ৳${t.entryFee}`
        );
      }

      // Check existing registration
      const existing = await tx.registration.findUnique({
        where: {
          userId_tournamentId: {
            userId: fresh.id,
            tournamentId: id,
          },
        },
      });
      if (existing) throw new Error("Already registered for this tournament");

      // Create registration
      await tx.registration.create({
        data: {
          userId: fresh.id,
          tournamentId: id,
        },
      });

      // Increment filledSlots
      const updated = await tx.tournament.update({
        where: { id },
        data: { filledSlots: { increment: 1 } },
      });

      // Decrement balance
      const updatedUser = await tx.user.update({
        where: { id: fresh.id },
        data: {
          balance: { decrement: t.entryFee },
          totalMatches: { increment: 1 },
        },
      });

      // Create transaction record
      await tx.transaction.create({
        data: {
          userId: fresh.id,
          type: "manual_adjust",
          method: "system",
          amount: -t.entryFee,
          status: "approved",
          reason: `Tournament entry: ${t.name}`,
          approvedBy: "system",
          approvedAt: new Date(),
        },
      });

      return { tournament: updated, user: updatedUser };
    });

    return json({
      tournament: {
        id: result.tournament.id,
        name: result.tournament.name,
        filledSlots: result.tournament.filledSlots,
        totalSlots: result.tournament.totalSlots,
        status: result.tournament.status,
      },
      balance: result.user.balance,
      registered: true,
    });
  } catch (e: any) {
    const msg = e?.message || "Failed to join";
    // Determine status code by message
    if (msg === "Tournament not found") return errorResponse(msg, 404);
    if (msg === "Authentication required") return errorResponse(msg, 401);
    return errorResponse(msg, 400);
  }
}
