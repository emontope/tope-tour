// Subscriptions — list (admin) & purchase (auth — demo auto-activate)
import { db } from "@/lib/db";
import {
  getUserFromRequest,
  requireAdmin,
  getSettings,
  json,
  errorResponse,
} from "@/lib/server-utils";

function serializeSub(s: any) {
  return {
    id: s.id,
    userId: s.userId,
    plan: s.plan,
    purchaseDate: s.purchaseDate.toISOString(),
    expiryDate: s.expiryDate.toISOString(),
    paymentMethod: s.paymentMethod,
    transactionId: s.transactionId,
    active: s.active,
    amount: s.amount,
    user: s.user
      ? {
          name: s.user.name,
          username: s.user.username,
          ttid: s.user.ttid,
        }
      : undefined,
  };
}

export async function GET(req: Request) {
  try {
    const admin = await requireAdmin(req);
    if (!admin) return errorResponse("Admin access required", 403);

    const subs = await db.subscription.findMany({
      include: {
        user: {
          select: { name: true, username: true, ttid: true },
        },
      },
      orderBy: { purchaseDate: "desc" },
    });

    return json({ subscriptions: subs.map(serializeSub) });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}

export async function POST(req: Request) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) return errorResponse("Authentication required", 401);

    const body = await req.json();
    const { plan, method, txId, idempotencyKey } = body || {};

    // ====== IDEMPOTENCY CHECK (anti-duplicate subscription) ======
    if (idempotencyKey && typeof idempotencyKey === "string") {
      const existing = await db.transaction.findFirst({
        where: {
          idempotencyKey: idempotencyKey.trim(),
          userId: user.id,
          type: "subscription",
        },
      });
      if (existing) {
        return json({
          transaction: existing,
          idempotent: true,
          message: "Subscription already processed (idempotent response)",
        });
      }
    }

    if (!plan || !["pro", "max"].includes(plan)) {
      return errorResponse("Invalid plan (must be pro or max)", 400);
    }
    if (method && !["bKash", "Nagad"].includes(method)) {
      return errorResponse("Invalid payment method", 400);
    }
    if (!txId || String(txId).trim().length < 4) {
      return errorResponse("Transaction ID (txId) must be at least 4 characters", 400);
    }

    // Read prices from admin-configured settings
    const settings = await getSettings();
    const amount = plan === "pro" ? settings.proPrice : settings.maxPrice;
    const now = new Date();
    const expiry = new Date(now);
    expiry.setDate(expiry.getDate() + 30);

    // Demo: auto-activate
    //
    // RACE-SAFE IDEMPOTENCY: If two simultaneous requests pass the SELECT above,
    // the $transaction below will throw Prisma P2002 (unique constraint on
    // idempotencyKey). We catch that and return the existing transaction.
    try {
      const result = await db.$transaction(async (tx) => {
        // Deactivate previous active subs for this user (best-effort)
        await tx.subscription.updateMany({
          where: { userId: user.id, active: true },
          data: { active: false },
        });

        const sub = await tx.subscription.create({
          data: {
            userId: user.id,
            plan,
            purchaseDate: now,
            expiryDate: expiry,
            paymentMethod: method || null,
            transactionId: String(txId).trim(),
            active: true,
            amount,
          },
        });

        const updatedUser = await tx.user.update({
          where: { id: user.id },
          data: { proStatus: plan, proExpiry: expiry },
        });

        const txn = await tx.transaction.create({
          data: {
            userId: user.id,
            type: "subscription",
            method: method || null,
            amount,
            txId: String(txId).trim(),
            status: "approved",
            reason: `Subscription: ${plan} plan (30 days)`,
            approvedBy: "system",
            approvedAt: now,
            idempotencyKey: idempotencyKey ? String(idempotencyKey).trim() : null,
          },
        });

        return { sub, user: updatedUser, txn };
      });

      return json(
        {
          subscription: serializeSub(result.sub),
          transaction: {
            id: result.txn.id,
            status: result.txn.status,
            amount: result.txn.amount,
          },
          user: {
            proStatus: result.user.proStatus,
            proExpiry: result.user.proExpiry
              ? result.user.proExpiry.toISOString()
              : null,
            balance: result.user.balance,
          },
        },
        201
      );
    } catch (createErr: any) {
      // Prisma P2002 = unique constraint violation on idempotencyKey
      if (
        createErr?.code === "P2002" &&
        idempotencyKey &&
        typeof idempotencyKey === "string"
      ) {
        const existing = await db.transaction.findFirst({
          where: {
            idempotencyKey: idempotencyKey.trim(),
            userId: user.id,
            type: "subscription",
          },
        });
        if (existing) {
          return json({
            transaction: existing,
            idempotent: true,
            message: "Subscription already processed (race-safe idempotent response)",
          });
        }
      }
      throw createErr;
    }
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}
