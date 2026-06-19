// Auth — me
import {
  getUserFromRequest,
  json,
  errorResponse,
} from "@/lib/server-utils";

export async function GET(req: Request) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) return errorResponse("Not authenticated", 401);
    return json({ user });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}
