// Auth — logout
import {
  getUserFromRequest,
  destroySession,
  json,
  errorResponse,
} from "@/lib/server-utils";

export async function POST(req: Request) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) return errorResponse("Not authenticated", 401);

    const auth = req.headers.get("authorization");
    const token = auth
      ? auth.startsWith("Bearer ")
        ? auth.slice(7)
        : auth
      : null;
    if (token) destroySession(token);

    return json({ success: true });
  } catch (e: any) {
    return errorResponse(e?.message || "Logout failed", 500);
  }
}
