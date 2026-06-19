// Promo codes — update / delete
import { db } from "@/lib/db";
import {
  requireAdmin,
  json,
  errorResponse,
  logAdminAction,
} from "@/lib/server-utils";

function serialize(p: any) {
  return {
    id: p.id,
    code: p.code,
    discountType: p.discountType,
    amount: p.amount,
    validFrom: p.validFrom.toISOString(),
    validTo: p.validTo.toISOString(),
    usageLimit: p.usageLimit,
    usedCount: p.usedCount,
    active: p.active,
    createdAt: p.createdAt.toISOString(),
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
    const existing = await db.promoCode.findUnique({ where: { id } });
    if (!existing) return errorResponse("Code not found", 404);

    const body = await req.json();
    const data: any = {};
    if (body.code !== undefined) data.code = String(body.code).trim();
    if (body.discountType !== undefined) {
      if (!["fixed", "percentage"].includes(body.discountType)) {
        return errorResponse("Invalid discountType", 400);
      }
      data.discountType = body.discountType;
    }
    if (body.amount !== undefined) data.amount = Number(body.amount);
    if (body.validFrom !== undefined) data.validFrom = new Date(body.validFrom);
    if (body.validTo !== undefined) data.validTo = new Date(body.validTo);
    if (body.usageLimit !== undefined)
      data.usageLimit = Number(body.usageLimit);
    if (body.active !== undefined) data.active = Boolean(body.active);

    const updated = await db.promoCode.update({ where: { id }, data });
    await logAdminAction(
      admin,
      "promo_code_update",
      "promo_code",
      id,
      `Updated promo code ${updated.code}`
    );

    return json({ code: serialize(updated) });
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
    const existing = await db.promoCode.findUnique({ where: { id } });
    if (!existing) return errorResponse("Code not found", 404);

    await db.promoCode.delete({ where: { id } });
    await logAdminAction(
      admin,
      "promo_code_delete",
      "promo_code",
      id,
      `Deleted promo code ${existing.code}`
    );

    return json({ success: true });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}
