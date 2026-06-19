// Users — ban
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

    // Prevent banning superiors
    if (
      target.role === "superadmin" &&
      admin.role !== "superadmin"
    ) {
      return errorResponse("Cannot ban a superadmin", 403);
    }
    if (target.id === admin.id) {
      return errorResponse("Cannot ban yourself", 400);
    }

    const body = await req.json().catch(() => ({}));
    const reason = body?.reason ? String(body.reason) : "Banned by admin";

    const u = await db.user.update({
      where: { id },
      data: { banned: true, banReason: reason },
    });

    await logAdminAction(
      admin,
      "user_ban",
      "user",
      id,
      `Banned ${u.username} — ${reason}`
    );

    return json({ success: true, banned: true, banReason: reason });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}
