// Mail — mark as read
import { db } from "@/lib/db";
import {
  getUserFromRequest,
  json,
  errorResponse,
} from "@/lib/server-utils";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) return errorResponse("Authentication required", 401);

    const { id } = await params;
    const mail = await db.mail.findUnique({ where: { id } });
    if (!mail) return errorResponse("Mail not found", 404);

    if (mail.recipientId !== user.id) {
      return errorResponse("Not authorized", 403);
    }

    if (!mail.read) {
      await db.mail.update({ where: { id }, data: { read: true } });
    }
    return json({ success: true, read: true });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}
