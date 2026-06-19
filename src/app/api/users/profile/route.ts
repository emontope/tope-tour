// Users — update own profile
import { db } from "@/lib/db";
import {
  getUserFromRequest,
  toSafeUser,
  json,
  errorResponse,
} from "@/lib/server-utils";
import type { Language, ThemeId } from "@/lib/types";

const VALID_LANGUAGES: Language[] = ["en", "bn"];
const VALID_THEMES: ThemeId[] = [
  "default",
  "neon",
  "ocean",
  "spiderman",
  "lambo",
  "garou",
];

export async function PATCH(req: Request) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) return errorResponse("Authentication required", 401);

    const body = await req.json();
    const data: any = {};
    if (body.name !== undefined) {
      const n = String(body.name).trim();
      if (n.length < 2) return errorResponse("Name too short", 400);
      data.name = n;
    }
    if (body.phone !== undefined) {
      data.phone =
        body.phone === null || body.phone === ""
          ? null
          : String(body.phone).trim();
    }
    if (body.language !== undefined) {
      if (!VALID_LANGUAGES.includes(body.language)) {
        return errorResponse("Invalid language", 400);
      }
      data.language = body.language;
    }
    if (body.theme !== undefined) {
      if (!VALID_THEMES.includes(body.theme)) {
        return errorResponse("Invalid theme", 400);
      }
      data.theme = body.theme;
    }
    if (body.darkMode !== undefined) {
      data.darkMode = Boolean(body.darkMode);
    }
    if (body.avatarUrl !== undefined) {
      data.avatarUrl =
        body.avatarUrl === null || body.avatarUrl === ""
          ? null
          : String(body.avatarUrl);
    }

    if (Object.keys(data).length === 0) {
      return errorResponse("No fields to update", 400);
    }

    const u = await db.user.update({ where: { id: user.id }, data });
    return json({ user: toSafeUser(u) });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}
