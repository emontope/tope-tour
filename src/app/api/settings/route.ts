// Settings — public GET & superadmin PATCH
import {
  getSettings,
  saveSetting,
  requireSuperadmin,
  json,
  errorResponse,
  logAdminAction,
} from "@/lib/server-utils";

export async function GET() {
  try {
    const settings = await getSettings();
    return json({
      bkashNumber: settings.bkashNumber,
      nagadNumber: settings.nagadNumber,
      telegramUrl: settings.telegramUrl,
      facebookUrl: settings.facebookUrl,
      minDeposit: settings.minDeposit,
      minWithdraw: settings.minWithdraw,
      proPrice: settings.proPrice,
      maxPrice: settings.maxPrice,
      announcement: settings.announcement,
      announcementActive: settings.announcementActive,
    });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}

export async function PATCH(req: Request) {
  try {
    const admin = await requireSuperadmin(req);
    if (!admin) return errorResponse("Superadmin access required", 403);

    const body = await req.json();
    const allowedKeys: Record<string, (v: any) => string> = {
      bkashNumber: (v) => String(v),
      nagadNumber: (v) => String(v),
      telegramUrl: (v) => String(v),
      facebookUrl: (v) => String(v),
      minDeposit: (v) => String(Number(v)),
      minWithdraw: (v) => String(Number(v)),
      proPrice: (v) => String(Number(v)),
      maxPrice: (v) => String(Number(v)),
      maintenanceMode: (v) => (v ? "true" : "false"),
      maintenanceMessage: (v) => String(v),
      announcement: (v) => String(v),
      announcementActive: (v) => (v ? "true" : "false"),
    };

    const updates: string[] = [];
    for (const key of Object.keys(body)) {
      if (allowedKeys[key]) {
        await saveSetting(key, allowedKeys[key](body[key]));
        updates.push(key);
      }
    }

    if (updates.length === 0) {
      return errorResponse("No valid settings to update", 400);
    }

    await logAdminAction(
      admin,
      "settings_update",
      "settings",
      null,
      `Updated settings: ${updates.join(", ")}`
    );

    const settings = await getSettings();
    return json({ settings });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}
