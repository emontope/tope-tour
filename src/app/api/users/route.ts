// Users — list (admin)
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
    const search = url.searchParams.get("search") || "";
    const filter = url.searchParams.get("filter") || "";

    const where: any = {};
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { username: { contains: search } },
        { email: { contains: search } },
        { ttid: { contains: search } },
        { phone: { contains: search } },
      ];
    }
    if (filter === "active") where.banned = false;
    if (filter === "banned") where.banned = true;
    if (filter === "pro" || filter === "max" || filter === "free") {
      where.proStatus = filter;
    }

    const users = await db.user.findMany({
      where,
      orderBy: { joinedDate: "desc" },
    });

    // Strip passwordHash
    const safe = users.map((u) => {
      const { passwordHash: _ph, ...rest } = u;
      return {
        ...rest,
        joinedDate: rest.joinedDate.toISOString(),
        proExpiry: rest.proExpiry ? rest.proExpiry.toISOString() : null,
        createdAt: rest.createdAt.toISOString(),
        updatedAt: rest.updatedAt.toISOString(),
      };
    });

    return json({ users: safe, count: safe.length });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}
