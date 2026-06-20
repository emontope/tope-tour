// Admin — user detail and update
import { db } from "@/lib/db";
import {
  requireAdmin,
  json,
  errorResponse,
} from "@/lib/server-utils";

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const admin = await requireAdmin(req);
    if (!admin) return errorResponse("Admin access required", 403);

    const user = await db.user.findUnique({
      where: { id: params.id },
      select: {
        id: true,
        ttid: true,
        name: true,
        username: true,
        email: true,
        phone: true,
        balance: true,
        role: true,
        banned: true,
        banReason: true,
        proStatus: true,
        joinedDate: true,
        totalMatches: true,
        totalScore: true,
      },
    });

    if (!user) return errorResponse("User not found", 404);
    return json(user);
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const admin = await requireAdmin(req);
    if (!admin) return errorResponse("Admin access required", 403);

    const body = await req.json();
    const { balance, role, banned, banReason, proStatus } = body;

    const user = await db.user.update({
      where: { id: params.id },
      data: {
        ...(balance !== undefined && { balance }),
        ...(role && { role }),
        ...(banned !== undefined && { banned }),
        ...(banReason !== undefined && { banReason }),
        ...(proStatus && { proStatus }),
      },
      select: {
        id: true,
        ttid: true,
        name: true,
        username: true,
        email: true,
        balance: true,
        role: true,
        banned: true,
      },
    });

    // Log admin action
    await db.adminLog.create({
      data: {
        adminId: admin.id,
        adminName: admin.name,
        action: "UPDATE_USER",
        targetType: "user",
        targetId: params.id,
        details: JSON.stringify({
          balance,
          role,
          banned,
          banReason,
          proStatus,
        }),
      },
    });

    return json(user);
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}

