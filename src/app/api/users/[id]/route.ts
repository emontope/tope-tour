// Users — get / patch by id
import { db } from "@/lib/db";
import {
  requireAdmin,
  json,
  errorResponse,
  logAdminAction,
} from "@/lib/server-utils";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin(req);
    if (!admin) return errorResponse("Admin access required", 403);

    const { id } = await params;
    const u = await db.user.findUnique({
      where: { id },
      include: {
        registrations: { include: { tournament: true } },
        subscriptions: true,
      },
    });
    if (!u) return errorResponse("User not found", 404);

    const { passwordHash: _ph, ...rest } = u;
    const safe = {
      ...rest,
      joinedDate: rest.joinedDate.toISOString(),
      proExpiry: rest.proExpiry ? rest.proExpiry.toISOString() : null,
      createdAt: rest.createdAt.toISOString(),
      updatedAt: rest.updatedAt.toISOString(),
      registrations: rest.registrations.map((r) => ({
        id: r.id,
        tournamentId: r.tournamentId,
        tournamentName: r.tournament.name,
        tournamentType: r.tournament.type,
        result: r.result,
        kills: r.kills,
        position: r.position,
        prizeWon: r.prizeWon,
        createdAt: r.createdAt.toISOString(),
      })),
      subscriptions: rest.subscriptions.map((s) => ({
        id: s.id,
        plan: s.plan,
        purchaseDate: s.purchaseDate.toISOString(),
        expiryDate: s.expiryDate.toISOString(),
        active: s.active,
        amount: s.amount,
      })),
    };

    return json({ user: safe });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin(req);
    if (!admin) return errorResponse("Admin access required", 403);

    const { id } = await params;
    const existing = await db.user.findUnique({ where: { id } });
    if (!existing) return errorResponse("User not found", 404);

    const body = await req.json();
    const data: any = {};
    const allowed = ["name", "phone", "proStatus", "role", "banned", "banReason", "theme", "language", "darkMode", "avatarUrl"];
    for (const k of allowed) {
      if (body[k] !== undefined) {
        if (k === "banned" || k === "darkMode") {
          data[k] = Boolean(body[k]);
        } else if (k === "banReason" || k === "phone" || k === "avatarUrl") {
          data[k] = body[k] === null ? null : String(body[k]);
        } else {
          data[k] = String(body[k]);
        }
      }
    }

    // Validate proStatus / role
    if (data.proStatus && !["free", "pro", "max"].includes(data.proStatus)) {
      return errorResponse("Invalid proStatus", 400);
    }
    if (data.role && !["player", "moderator", "admin", "superadmin"].includes(data.role)) {
      return errorResponse("Invalid role", 400);
    }

    // Prevent self-demotion of last superadmin (best-effort)
    if (
      admin.id === id &&
      data.role &&
      data.role !== "superadmin" &&
      existing.role === "superadmin"
    ) {
      const superadmins = await db.user.count({ where: { role: "superadmin" } });
      if (superadmins <= 1) {
        return errorResponse("Cannot demote the last superadmin", 400);
      }
    }

    const u = await db.user.update({ where: { id }, data });
    await logAdminAction(
      admin,
      "user_update",
      "user",
      id,
      `Updated user ${u.username} — fields: ${Object.keys(data).join(", ")}`
    );

    const { passwordHash: _ph, ...rest } = u;
    const safe = {
      ...rest,
      joinedDate: rest.joinedDate.toISOString(),
      proExpiry: rest.proExpiry ? rest.proExpiry.toISOString() : null,
      createdAt: rest.createdAt.toISOString(),
      updatedAt: rest.updatedAt.toISOString(),
    };
    return json({ user: safe });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}
