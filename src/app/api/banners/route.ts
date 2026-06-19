// Banners — list (public) & create (admin)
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

export async function GET() {
  try {
    const now = new Date();
    const banners = await db.banner.findMany({
      where: { active: true },
      orderBy: { order: "asc" },
    });

    const visible = banners.filter((b) => {
      if (b.scheduleFrom && b.scheduleFrom > now) return false;
      if (b.scheduleTo && b.scheduleTo < now) return false;
      return true;
    });

    return json({ banners: visible.map(serialize) });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}

export async function POST(req: Request) {
  try {
    const admin = await requireAdmin(req);
    if (!admin) return errorResponse("Admin access required", 403);

    const body = await req.json();
    const { title, imageUrl, linkUrl, scheduleFrom, scheduleTo, active, order } =
      body || {};

    if (!imageUrl) return errorResponse("imageUrl is required", 400);

    const created = await db.banner.create({
      data: {
        title: title ? String(title) : null,
        imageUrl: String(imageUrl),
        linkUrl: linkUrl ? String(linkUrl) : null,
        scheduleFrom: scheduleFrom ? new Date(scheduleFrom) : null,
        scheduleTo: scheduleTo ? new Date(scheduleTo) : null,
        active: active !== undefined ? Boolean(active) : true,
        order: Number(order) || 0,
      },
    });

    await logAdminAction(
      admin,
      "banner_create",
      "banner",
      created.id,
      `Created banner ${created.title || created.imageUrl}`
    );

    return json({ banner: serialize(created) }, 201);
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}
