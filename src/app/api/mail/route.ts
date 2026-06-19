// Mail — list & send
import { db } from "@/lib/db";
import {
  getUserFromRequest,
  requireAdmin,
  json,
  errorResponse,
  logAdminAction,
} from "@/lib/server-utils";

function serializeMail(m: any) {
  return {
    id: m.id,
    senderId: m.senderId,
    recipientId: m.recipientId,
    title: m.title,
    body: m.body,
    read: m.read,
    createdAt: m.createdAt.toISOString(),
    sender: m.sender
      ? { name: m.sender.name, username: m.sender.username }
      : null,
    recipient: m.recipient
      ? { name: m.recipient.name, username: m.recipient.username }
      : null,
  };
}

export async function GET(req: Request) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) return errorResponse("Authentication required", 401);

    const admin = await requireAdmin(req);

    let mails;
    if (admin) {
      mails = await db.mail.findMany({
        include: {
          sender: { select: { name: true, username: true } },
          recipient: { select: { name: true, username: true } },
        },
        orderBy: { createdAt: "desc" },
      });
    } else {
      mails = await db.mail.findMany({
        where: { recipientId: user.id },
        include: {
          sender: { select: { name: true, username: true } },
        },
        orderBy: { createdAt: "desc" },
      });
    }

    return json({ mails: mails.map(serializeMail) });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}

export async function POST(req: Request) {
  try {
    const admin = await requireAdmin(req);
    if (!admin) return errorResponse("Admin access required", 403);

    const body = await req.json();
    const { recipientId, title, body: mailBody } = body || {};
    if (!recipientId || !title || !mailBody) {
      return errorResponse("recipientId, title and body are required", 400);
    }

    const recipient = await db.user.findUnique({
      where: { id: String(recipientId) },
      select: { id: true, username: true },
    });
    if (!recipient) return errorResponse("Recipient not found", 404);

    const mail = await db.mail.create({
      data: {
        senderId: admin.id,
        recipientId: recipient.id,
        title: String(title),
        body: String(mailBody),
      },
      include: {
        sender: { select: { name: true, username: true } },
        recipient: { select: { name: true, username: true } },
      },
    });

    await logAdminAction(
      admin,
      "mail_send",
      "mail",
      mail.id,
      `Sent mail "${mail.title}" to ${recipient.username}`
    );

    return json({ mail: serializeMail(mail) }, 201);
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}
