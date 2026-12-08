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

async function emitRemote(
  room: string,
  event: string,
  payload: unknown
): Promise<void> {
  const remoteBase = (
    process.env.SOCKET_SERVER_URL ||
    process.env.NEXT_PUBLIC_SOCKET_URL ||
    ""
  )
    .trim()
    .replace(/\/+$/, "");
  const secret = (
    process.env.SOCKET_BRIDGE_SECRET ||
    process.env.JWT_SECRET ||
    ""
  ).trim();
  if (!remoteBase || !secret) return;

  try {
    await fetch(`${remoteBase}/internal/emit`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-socket-secret": secret,
      },
      body: JSON.stringify({ room, event, payload }),
      cache: "no-store",
    });
  } catch (err) {
    console.error("Remote socket emit failed:", err);
  }
}

export function emitToRoom(
  room: string,
  event: string,
  payload: unknown
): Promise<void> {
  const io = getIO();
  if (io) {
    io.to(room).emit(event, payload);
    return Promise.resolve();
  }
  return emitRemote(room, event, payload);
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

  await emitToRoom(`user:${String(params.userId)}`, "notification:new", formatted);
  return formatted;
}
