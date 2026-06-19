// Redeem codes — list & create
import { db } from "@/lib/db";
import {
  requireAdmin,
  json,
  errorResponse,
  logAdminAction,
} from "@/lib/server-utils";

function serialize(r: any) {
  return {
    id: r.id,
    code: r.code,
    reward: r.reward,
    usageLimit: r.usageLimit,
    usedCount: r.usedCount,
    expiry: r.expiry ? r.expiry.toISOString() : null,
    active: r.active,
    vipOnly: r.vipOnly,
    createdAt: r.createdAt.toISOString(),
  };
}

export async function GET(req: Request) {
  try {
    const admin = await requireAdmin(req);
    if (!admin) return errorResponse("Admin access required", 403);

    const codes = await db.redeemCode.findMany({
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
    const { code, reward, usageLimit, expiry, vipOnly, active } = body || {};

    if (!code || !reward) {
      return errorResponse("code and reward are required", 400);
    }

    const exists = await db.redeemCode.findUnique({
      where: { code: String(code).trim() },
    });
    if (exists) return errorResponse("Code already exists", 400);

    const created = await db.redeemCode.create({
      data: {
        code: String(code).trim(),
        reward: Number(reward),
        usageLimit: Number(usageLimit) || 0,
        expiry: expiry ? new Date(expiry) : null,
        vipOnly: Boolean(vipOnly),
        active: active !== undefined ? Boolean(active) : true,
      },
    });

    await logAdminAction(
      admin,
      "redeem_code_create",
      "redeem_code",
      created.id,
      `Created redeem code ${created.code} (reward ৳${created.reward})`
    );

    return json({ code: serialize(created) }, 201);
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}
