import type { Server as SocketIOServer } from "socket.io";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Notification, type NotificationType } from "@/models/Notification";

declare global {
  // eslint-disable-next-line no-var
  var __swasthyaIo: SocketIOServer | undefined;
}

export function setIO(io: SocketIOServer): void {
  globalThis.__swasthyaIo = io;
}

export function getIO(): SocketIOServer | null {
  return globalThis.__swasthyaIo ?? null;
}

export function emitToRoom(
  room: string,
  event: string,
  payload: unknown
): void {
  const io = getIO();
  if (!io) return;
  io.to(room).emit(event, payload);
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

  const formatted = {
    _id: String(doc._id),
    type: doc.type,
    title: doc.title,
    message: doc.message,
    link: doc.link,
    isRead: doc.isRead,
    createdAt: doc.createdAt,
  };

  emitToRoom(`user:${String(params.userId)}`, "notification:new", formatted);
  return formatted;
}
