// Admin — transactions list
import { db } from "@/lib/db";
import {
  requireAdmin,
  json,
  errorResponse,
} from "@/lib/server-utils";

export async function GET(req: Request) {
  try {
    const admin = await requireAdmin(req);
    if (!admin) return errorResponse("Admin access required", 403);

    const url = new URL(req.url);
    const status = url.searchParams.get("status") || "";
    const search = url.searchParams.get("search") || "";
    const page = parseInt(url.searchParams.get("page") || "1");
    const limit = parseInt(url.searchParams.get("limit") || "50");
    const skip = (page - 1) * limit;

    const where: any = {};
    if (status) {
      where.status = status;
    }
    if (search) {
      where.OR = [
        { txId: { contains: search, mode: "insensitive" } },
        { user: { name: { contains: search, mode: "insensitive" } } },
        { user: { email: { contains: search, mode: "insensitive" } } },
      ];
    }

    const [transactions, total] = await Promise.all([
      db.transaction.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
      db.transaction.count({ where }),
    ]);

    const formatted = transactions.map((tx) => ({
      id: tx.id,
      userId: tx.userId,
      userName: tx.user.name,
      type: tx.type,
      method: tx.method,
      amount: tx.amount,
      status: tx.status,
      txId: tx.txId,
      reason: tx.reason,
      createdAt: tx.createdAt,
    }));

    return json({
      transactions: formatted,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (e: any) {
    return errorResponse(e?.message || "Failed", 500);
  }
}

