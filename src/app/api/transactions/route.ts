// Transactions — list & create
import { db } from "@/lib/db";
import {
  getUserFromRequest,
  requireAdmin,
  json,
  errorResponse,
  getSettings,
} from "@/lib/server-utils";

function serializeTx(t: any) {
  return {
    id: t.id,
    userId: t.userId,
    type: t.type,
    method: t.method,
    amount: t.amount,
    txId: t.txId,
    withdrawNumber: t.withdrawNumber,
    status: t.status,
    reason: t.reason,
    promoCode: t.promoCode,
    promoBonus: t.promoBonus,
    approvedBy: t.approvedBy,
    approvedAt: t.approvedAt ? t.approvedAt.toISOString() : null,
    createdAt: t.createdAt.toISOString(),
    user: t.user
      ? {
          name: t.user.name,
          username: t.user.username,
          ttid: t.user.ttid,
        }
      : undefined,
  };
}

export async function GET(req: Request) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) return errorResponse("Authentication required", 401);

    const admin = await requireAdmin(req);
    const url = new URL(req.url);
    const status = url.searchParams.get("status");
    const type = url.searchParams.get("type");

    const where: any = {};
    if (status) where.status = status;
    if (type) where.type = type;
    if (!admin) where.userId = user.id;

    const txs = await db.transaction.findMany({
      where,
      include: admin
        ? {
            user: {
              select: { name: true, username: true, ttid: true },
            },
          }
        : undefined,
      orderBy: { createdAt: "desc" },
    });

    return json({ transactions: txs.map(serializeTx) });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}

export async function POST(req: Request) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) return errorResponse("Authentication required", 401);

    const body = await req.json();
    const { type, method, amount, txId, withdrawNumber, promoCode, idempotencyKey } =
      body || {};

    // ====== IDEMPOTENCY CHECK (anti-duplicate) ======
    // If an idempotencyKey is provided and already exists in the DB,
    // return the original transaction instead of creating a duplicate.
    // This protects against double-swipe, network retry, or race conditions.
    if (idempotencyKey && typeof idempotencyKey === "string") {
      const existing = await db.transaction.findUnique({
        where: { idempotencyKey: idempotencyKey.trim() },
      });
      if (existing) {
        // Verify the transaction belongs to the requesting user
        if (existing.userId !== user.id) {
          return errorResponse("Idempotency key mismatch", 403);
        }
        // Return the existing transaction — no duplicate created
        return json({
          transaction: serializeTx(existing),
          idempotent: true,
          message: "Transaction already exists (idempotent response)",
        });
      }
    }

    if (!type || (type !== "deposit" && type !== "withdraw")) {
      return errorResponse("Type must be deposit or withdraw", 400);
    }
    const amt = Number(amount);
    if (!amt || amt <= 0 || !Number.isFinite(amt)) {
      return errorResponse("Invalid amount", 400);
    }
    // Method is required for both deposit and withdraw
    if (!method || !["bKash", "Nagad"].includes(method)) {
      return errorResponse("Method must be bKash or Nagad", 400);
    }
    // Validate txId length for deposits (prevent empty/garbage submissions)
    if (type === "deposit" && (!txId || String(txId).trim().length < 4)) {
      return errorResponse("Transaction ID must be at least 4 characters", 400);
    }
    // Validate withdraw number
    if (type === "withdraw" && (!withdrawNumber || String(withdrawNumber).trim().length < 6)) {
      return errorResponse("Withdraw number must be at least 6 characters", 400);
    }

    const settings = await getSettings();

    if (type === "deposit") {
      if (amt < settings.minDeposit) {
        return errorResponse(
          `Minimum deposit is ৳${settings.minDeposit}`,
          400
        );
      }
    } else {
      if (amt < settings.minWithdraw) {
        return errorResponse(
          `Minimum withdrawal is ৳${settings.minWithdraw}`,
          400
        );
      }
      // Check balance for withdrawal — backend is source of truth, NOT frontend
      const fresh = await db.user.findUnique({ where: { id: user.id } });
      if (!fresh || fresh.balance < amt) {
        return errorResponse("Insufficient balance", 400);
      }
    }

    // Validate promo code (for deposit only) — server-side only
    let promoBonus = 0;
    let promoCodeStored: string | null = null;
    if (type === "deposit" && promoCode) {
      const pc = await db.promoCode.findUnique({
        where: { code: String(promoCode).trim() },
      });
      if (pc) {
        const now = new Date();
        const valid =
          pc.active &&
          pc.validFrom <= now &&
          pc.validTo >= now &&
          (pc.usageLimit === 0 || pc.usedCount < pc.usageLimit);
        if (valid) {
          promoCodeStored = pc.code;
          promoBonus =
            pc.discountType === "percentage"
              ? Math.round((amt * pc.amount) / 100)
              : pc.amount;
        }
      }
    }

    // Create the transaction — backend decides final status (always "pending" for player-initiated)
    // Balance is NEVER modified here for deposits/withdraws — only on admin approval.
    //
    // RACE-SAFE IDEMPOTENCY: The SELECT-then-INSERT pattern above has a TOCTOU race.
    // If two simultaneous requests pass the SELECT, one INSERT will fail with
    // Prisma error P2002 (unique constraint violation on idempotencyKey).
    // We catch that specific error and return the existing transaction — this
    // guarantees NO duplicate is ever created, even under concurrent load.
    try {
      const tx = await db.transaction.create({
        data: {
          userId: user.id,
          type,
          method: method || null,
          amount: amt,
          txId: type === "deposit" ? String(txId).trim() : null,
          withdrawNumber:
            type === "withdraw" ? String(withdrawNumber).trim() : null,
          status: "pending",
          promoCode: promoCodeStored,
          promoBonus,
          idempotencyKey: idempotencyKey ? String(idempotencyKey).trim() : null,
        },
      });

      return json({ transaction: serializeTx(tx) }, 201);
    } catch (createErr: any) {
      // Prisma P2002 = unique constraint violation
      if (
        createErr?.code === "P2002" &&
        idempotencyKey &&
        typeof idempotencyKey === "string"
      ) {
        // Race condition: another request created the transaction first.
        // Fetch and return the winning transaction.
        const existing = await db.transaction.findUnique({
          where: { idempotencyKey: idempotencyKey.trim() },
        });
        if (existing) {
          if (existing.userId !== user.id) {
            return errorResponse("Idempotency key mismatch", 403);
          }
          return json({
            transaction: serializeTx(existing),
            idempotent: true,
            message: "Transaction already exists (race-safe idempotent response)",
          });
        }
      }
      // Re-throw non-idempotency errors
      throw createErr;
    }
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}
