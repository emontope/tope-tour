// Users — unban
import { db } from "@/lib/db";
import {
  requireAdmin,
  json,
  errorResponse,
  logAdminAction,
} from "@/lib/server-utils";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin(req);
    if (!admin) return errorResponse("Admin access required", 403);

    const { id } = await params;
    const target = await db.user.findUnique({ where: { id } });
    if (!target) return errorResponse("User not found", 404);

    const u = await db.user.update({
      where: { id },
      data: { banned: false, banReason: null },
    });

    await logAdminAction(
      admin,
      "user_unban",
      "user",
      id,
      `Unbanned ${u.username}`
    );

    return json({ success: true, banned: false });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}
