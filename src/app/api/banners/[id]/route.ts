// Banners — update / delete
import { db } from "@/lib/db";
import {
  requireAdmin,
  json,
  errorResponse,
  logAdminAction,
} from "@/lib/server-utils";

function serialize(b: any) {
  return {
    id: b.id,
    title: b.title,
    imageUrl: b.imageUrl,
    linkUrl: b.linkUrl,
    scheduleFrom: b.scheduleFrom ? b.scheduleFrom.toISOString() : null,
    scheduleTo: b.scheduleTo ? b.scheduleTo.toISOString() : null,
    active: b.active,
    order: b.order,
    createdAt: b.createdAt.toISOString(),
  };
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin(req);
    if (!admin) return errorResponse("Admin access required", 403);

    const { id } = await params;
    const existing = await db.banner.findUnique({ where: { id } });
    if (!existing) return errorResponse("Banner not found", 404);

    const body = await req.json();
    const data: any = {};
    if (body.title !== undefined) {
      data.title = body.title === null ? null : String(body.title);
    }
    if (body.imageUrl !== undefined) data.imageUrl = String(body.imageUrl);
    if (body.linkUrl !== undefined) {
      data.linkUrl = body.linkUrl === null ? null : String(body.linkUrl);
    }
    if (body.scheduleFrom !== undefined) {
      data.scheduleFrom = body.scheduleFrom ? new Date(body.scheduleFrom) : null;
    }
    if (body.scheduleTo !== undefined) {
      data.scheduleTo = body.scheduleTo ? new Date(body.scheduleTo) : null;
    }
    if (body.active !== undefined) data.active = Boolean(body.active);
    if (body.order !== undefined) data.order = Number(body.order);

    const updated = await db.banner.update({ where: { id }, data });
    await logAdminAction(
      admin,
      "banner_update",
      "banner",
      id,
      `Updated banner ${updated.title || updated.imageUrl}`
    );

    return json({ banner: serialize(updated) });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin(req);
    if (!admin) return errorResponse("Admin access required", 403);

    const { id } = await params;
    const existing = await db.banner.findUnique({ where: { id } });
    if (!existing) return errorResponse("Banner not found", 404);

    await db.banner.delete({ where: { id } });
    await logAdminAction(
      admin,
      "banner_delete",
      "banner",
      id,
      `Deleted banner ${existing.title || existing.imageUrl}`
    );

    return json({ success: true });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}
