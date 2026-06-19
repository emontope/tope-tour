// Transactions — approve (with referral commission trigger)
import { db } from "@/lib/db";
import {
  requireAdmin,
  json,
  errorResponse,
  logAdminAction,
} from "@/lib/server-utils";

// Referral commission rate: 10%
const COMMISSION_RATE = 0.10;

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin(req);
    if (!admin) return errorResponse("Admin access required", 403);

    const { id } = await params;
    const tx = await db.transaction.findUnique({ where: { id } });
    if (!tx) return errorResponse("Transaction not found", 404);
    if (tx.status !== "pending") {
      return errorResponse(`Transaction already ${tx.status}`, 400);
    }

    let commissionResult: { given: boolean; amount?: number; referrerId?: string } = {
      given: false,
    };

    if (tx.type === "deposit") {
      const credit = tx.amount + tx.promoBonus;
      await db.$transaction(async (t) => {
        // 1. Credit the depositor's balance
        await t.user.update({
          where: { id: tx.userId },
          data: { balance: { increment: credit } },
        });
        // 2. Mark transaction approved
        await t.transaction.update({
          where: { id },
          data: {
            status: "approved",
            approvedBy: admin.id,
            approvedAt: new Date(),
          },
        });
        // 3. Increment promo usage
        if (tx.promoCode) {
          await t.promoCode.updateMany({
            where: { code: tx.promoCode },
            data: { usedCount: { increment: 1 } },
          });
        }

        // 4. REFERRAL COMMISSION — only on deposit success
        //    If the depositor has a referrer, give referrer 10% of deposit amount.
        //    Guard against duplicate commission via @@unique([transactionId]) on ReferralEarning.
        const depositor = await t.user.findUnique({
          where: { id: tx.userId },
          select: { referredByCode: true },
        });

        if (depositor?.referredByCode) {
          // Find the referrer by their referral code
          const referrer = await t.user.findUnique({
            where: { referralCode: depositor.referredByCode },
            select: { id: true },
          });

          if (referrer && referrer.id !== tx.userId) {
            // Self-referral guard (should never happen, but safety check)
            const commissionAmount = Math.floor(tx.amount * COMMISSION_RATE);

            if (commissionAmount > 0) {
              // Try to create the commission record.
              // If it already exists for this transaction, the unique constraint
              // will throw — we catch and skip (idempotent).
              try {
                await t.referralEarning.create({
                  data: {
                    referrerId: referrer.id,
                    referredUserId: tx.userId,
                    transactionId: id,
                    commissionAmount,
                  },
                });

                // Credit referrer's balance atomically
                await t.user.update({
                  where: { id: referrer.id },
                  data: { balance: { increment: commissionAmount } },
                });

                // Create a transaction record for the referrer (for history)
                await t.transaction.create({
                  data: {
                    userId: referrer.id,
                    type: "referral_commission",
                    method: "system",
                    amount: commissionAmount,
                    status: "approved",
                    reason: `10% referral commission from deposit ৳${tx.amount}`,
                    approvedBy: admin.id,
                    approvedAt: new Date(),
                  },
                });

                commissionResult = {
                  given: true,
                  amount: commissionAmount,
                  referrerId: referrer.id,
                };
              } catch {
                // Duplicate commission for this transaction — skip (idempotent)
              }
            }
          }
        }
      });
    } else if (tx.type === "withdraw") {
      const fresh = await db.user.findUnique({ where: { id: tx.userId } });
      if (!fresh) return errorResponse("User not found", 404);
      if (fresh.balance < tx.amount) {
        return errorResponse(
          "User has insufficient balance for withdrawal",
          400
        );
      }
      await db.$transaction(async (t) => {
        await t.user.update({
          where: { id: tx.userId },
          data: { balance: { decrement: tx.amount } },
        });
        await t.transaction.update({
          where: { id },
          data: {
            status: "approved",
            approvedBy: admin.id,
            approvedAt: new Date(),
          },
        });
      });
    } else {
      // manual_adjust / subscription / redeem — just approve (no commission)
      await db.transaction.update({
        where: { id },
        data: {
          status: "approved",
          approvedBy: admin.id,
          approvedAt: new Date(),
        },
      });
    }

    await logAdminAction(
      admin,
      "transaction_approve",
      "transaction",
      id,
      `Approved ${tx.type} of ৳${tx.amount} for user ${tx.userId}` +
        (commissionResult.given
          ? ` (referral commission ৳${commissionResult.amount} → ${commissionResult.referrerId})`
          : "")
    );

    const updated = await db.transaction.findUnique({ where: { id } });
    return json({
      transaction: updated,
      referralCommission: commissionResult,
    });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}
