import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Notification, type NotificationType } from "@/models/Notification";

/**
 * Lightweight notification persistence helper (HTTP polling / useLiveQuery).
 * Kept exported as emitToRoom no-op for route compatibility without WebSockets.
 */
export async function emitToRoom(
  room: string,
  event: string,
  payload: unknown
): Promise<void> {
  void room;
  void event;
  void payload;
  return Promise.resolve();
}

export async function createAndEmitNotification(params: {
  userId: string | mongoose.Types.ObjectId;
  type: NotificationType;
  title: string;
  message: string;
  link: string;
}): Promise<{
  _id: string;
  type: NotificationType;
  title: string;
  message: string;
  link: string;
  isRead: boolean;
  createdAt: Date;
}> {
  await connectDB();
  const doc = await Notification.create({
    userId: params.userId,
    type: params.type,
    title: params.title,
    message: params.message,
    link: params.link,
    isRead: false,
  });

  return {
    _id: String(doc._id),
    type: doc.type,
    title: doc.title,
    message: doc.message,
    link: doc.link,
    isRead: doc.isRead,
    createdAt: doc.createdAt,
  };
}
