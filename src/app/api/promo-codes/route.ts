// Promo codes — list & create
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

export async function GET(req: Request) {
  try {
    const admin = await requireAdmin(req);
    if (!admin) return errorResponse("Admin access required", 403);

    const codes = await db.promoCode.findMany({
      orderBy: { createdAt: "desc" },
    });
    return json({ codes: codes.map(serialize) });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}

export async function POST(req: Request) {
  try {
    const admin = await requireAdmin(req);
    if (!admin) return errorResponse("Admin access required", 403);

    const body = await req.json();
    const {
      code,
      discountType,
      amount,
      validFrom,
      validTo,
      usageLimit,
      active,
    } = body || {};

    if (!code || !discountType || !amount || !validFrom || !validTo) {
      return errorResponse("Missing required fields", 400);
    }
    if (!["fixed", "percentage"].includes(discountType)) {
      return errorResponse("discountType must be fixed or percentage", 400);
    }

    const exists = await db.promoCode.findUnique({
      where: { code: String(code).trim() },
    });
    if (exists) return errorResponse("Code already exists", 400);

    const created = await db.promoCode.create({
      data: {
        code: String(code).trim(),
        discountType,
        amount: Number(amount),
        validFrom: new Date(validFrom),
        validTo: new Date(validTo),
        usageLimit: Number(usageLimit) || 0,
        active: active !== undefined ? Boolean(active) : true,
      },
    });

    await logAdminAction(
      admin,
      "promo_code_create",
      "promo_code",
      created.id,
      `Created promo code ${created.code}`
    );

    return json({ code: serialize(created) }, 201);
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}
