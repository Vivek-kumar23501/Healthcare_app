import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { Notification } from "@/models/Notification";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireRole(["user", "doctor", "hospital", "admin"]);
  if (auth.errorResponse) return auth.errorResponse;

  await connectDB();
  const [items, unreadCount] = await Promise.all([
    Notification.find({ userId: auth.user._id })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean(),
    Notification.countDocuments({ userId: auth.user._id, isRead: false }),
  ]);

  return NextResponse.json({
    notifications: items.map((n) => ({
      _id: String(n._id),
      type: n.type,
      title: n.title,
      message: n.message,
      link: n.link,
      isRead: n.isRead,
      createdAt: n.createdAt,
    })),
    unreadCount,
  });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireRole(["user", "doctor", "hospital", "admin"]);
  if (auth.errorResponse) return auth.errorResponse;

  const body = await req.json().catch(() => ({}));
  await connectDB();

  if (body.markAll) {
    await Notification.updateMany(
      { userId: auth.user._id, isRead: false },
      { $set: { isRead: true } }
    );
    return NextResponse.json({ message: "All notifications marked as read." });
  }

  if (body.id) {
    await Notification.updateOne(
      { _id: body.id, userId: auth.user._id },
      { $set: { isRead: true } }
    );
    return NextResponse.json({ message: "Notification marked as read." });
  }

  return NextResponse.json({ error: "Invalid request." }, { status: 400 });
}
