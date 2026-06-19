// Referrals — get current user's referral stats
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

    // Find all users referred by this user
    const referrals = await db.referral.findMany({
      where: { referrerId: user.id },
      include: {
        referredUser: {
          select: {
            id: true,
            name: true,
            username: true,
            ttid: true,
            joinedDate: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const referredUsers = referrals.map((r) => ({
      id: r.referredUser.id,
      name: r.referredUser.name,
      username: r.referredUser.username,
      ttid: r.referredUser.ttid,
      joinedDate: r.referredUser.joinedDate.toISOString(),
      rewardGiven: r.rewardGiven,
    }));

    return json({
      referralCode: user.referralCode,
      referredByCode: user.referredByCode,
      referralCount: referrals.length,
      referredUsers,
    });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed to fetch referrals", 500);
  }
}
