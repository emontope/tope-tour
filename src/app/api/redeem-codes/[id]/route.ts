// Redeem codes — update / delete
import { db } from "@/lib/db";
import {
  requireAdmin,
  json,
  errorResponse,
  logAdminAction,
} from "@/lib/server-utils";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin(req);
    if (!admin) return errorResponse("Admin access required", 403);

    const { id } = await params;
    const existing = await db.redeemCode.findUnique({ where: { id } });
    if (!existing) return errorResponse("Code not found", 404);

    const body = await req.json();
    const data: any = {};
    if (body.code !== undefined) data.code = String(body.code).trim();
    if (body.reward !== undefined) data.reward = Number(body.reward);
    if (body.usageLimit !== undefined)
      data.usageLimit = Number(body.usageLimit);
    if (body.expiry !== undefined) {
      data.expiry = body.expiry ? new Date(body.expiry) : null;
    }
    if (body.vipOnly !== undefined) data.vipOnly = Boolean(body.vipOnly);
    if (body.active !== undefined) data.active = Boolean(body.active);

    const updated = await db.redeemCode.update({ where: { id }, data });
    await logAdminAction(
      admin,
      "redeem_code_update",
      "redeem_code",
      id,
      `Updated redeem code ${updated.code}`
    );

    return json({
      code: {
        id: updated.id,
        code: updated.code,
        reward: updated.reward,
        usageLimit: updated.usageLimit,
        usedCount: updated.usedCount,
        expiry: updated.expiry ? updated.expiry.toISOString() : null,
        active: updated.active,
        vipOnly: updated.vipOnly,
        createdAt: updated.createdAt.toISOString(),
      },
    });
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
    const existing = await db.redeemCode.findUnique({ where: { id } });
    if (!existing) return errorResponse("Code not found", 404);

    await db.redeemCode.delete({ where: { id } });
    await logAdminAction(
      admin,
      "redeem_code_delete",
      "redeem_code",
      id,
      `Deleted redeem code ${existing.code}`
    );

    return json({ success: true });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}
