// Leaderboard — top users
import { db } from "@/lib/db";
import { json, errorResponse } from "@/lib/server-utils";

export async function GET() {
  try {
    const users = await db.user.findMany({
      where: { banned: false },
      select: {
        id: true,
        name: true,
        username: true,
        totalScore: true,
        proStatus: true,
        avatarUrl: true,
      },
      orderBy: { totalScore: "desc" },
      take: 50,
    });

    const leaderboard = users.map((u, i) => ({
      rank: i + 1,
      id: u.id,
      name: u.name,
      username: u.username,
      score: u.totalScore,
      proStatus: u.proStatus,
      avatarUrl: u.avatarUrl,
    }));

    return json({ leaderboard });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}
