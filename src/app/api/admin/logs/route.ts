// Admin — logs (paginated, filterable)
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
    const action = url.searchParams.get("action");
    const limit = Math.min(
      Math.max(parseInt(url.searchParams.get("limit") || "100", 10), 1),
      500
    );
    const cursor = url.searchParams.get("cursor"); // log id for "after"

    const where: any = {};
    if (action) where.action = action;

    const logs = await db.adminLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: limit + 1,
      ...(cursor
        ? { cursor: { id: cursor }, skip: 1 }
        : {}),
    });

    const hasMore = logs.length > limit;
    const items = hasMore ? logs.slice(0, limit) : logs;
    const nextCursor = hasMore ? items[items.length - 1].id : null;

    const safe = items.map((l) => ({
      id: l.id,
      adminId: l.adminId,
      adminName: l.adminName,
      action: l.action,
      targetType: l.targetType,
      targetId: l.targetId,
      details: l.details,
      createdAt: l.createdAt.toISOString(),
    }));

    return json({ logs: safe, nextCursor });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}
