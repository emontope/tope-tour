// Mail — search users (admin)
import { db } from "@/lib/db";
import {
  requireAdmin,
  json,
  errorResponse,
} from "@/lib/server-utils";

export async function GET(req: Request) {
  try {
    const admin = await requireAdmin(req);
    if (!admin) return errorResponse("Admin access required", 403);

    const url = new URL(req.url);
    const q = (url.searchParams.get("q") || "").trim();
    if (!q) return json({ users: [] });

    const users = await db.user.findMany({
      where: {
        OR: [
          { name: { contains: q } },
          { username: { contains: q } },
          { ttid: { contains: q } },
          { email: { contains: q } },
        ],
      },
      select: {
        id: true,
        name: true,
        username: true,
        ttid: true,
        email: true,
        avatarUrl: true,
      },
      take: 20,
    });

    return json({ users });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}
