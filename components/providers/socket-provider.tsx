"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { io, type Socket } from "socket.io-client";
import { Phone, PhoneOff, Video } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export interface LiveNotification {
  _id: string;
  type: string;
  title: string;
  message: string;
  link: string;
  isRead: boolean;
  createdAt: string;
}

export interface IncomingCallPayload {
  appointmentId: string;
  doctorName: string;
  specialization: string;
  consultationType: "video" | "audio";
  date: string;
  slot: string;
}

interface SocketContextValue {
  socket: Socket | null;
  connected: boolean;
  notifications: LiveNotification[];
  unreadCount: number;
  refreshNotifications: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
}

const SocketContext = React.createContext<SocketContextValue | undefined>(
  undefined
);

function startRingtone(): () => void {
  if (typeof window === "undefined") return () => {};
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return () => {};

  let ctx: AudioContext | null = null;
  let interval: ReturnType<typeof setInterval> | null = null;

  try {
    ctx = new AudioCtx();
    const playTone = () => {
      if (!ctx || ctx.state === "closed") return;
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.18);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.46);
    };
    playTone();
    interval = setInterval(playTone, 1800);
  } catch {
    // autoplay blocked before user gesture
  }

  return () => {
    if (interval) clearInterval(interval);
    if (ctx && ctx.state !== "closed") {
      ctx.close().catch(() => {});
    }
  };
}

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { toast } = useToast();

  const [socket, setSocket] = React.useState<Socket | null>(null);
  const [connected, setConnected] = React.useState(false);
  const [notifications, setNotifications] = React.useState<LiveNotification[]>([]);
  const [unreadCount, setUnreadCount] = React.useState(0);
  const [incomingCall, setIncomingCall] =
    React.useState<IncomingCallPayload | null>(null);

  const ringCleanupRef = React.useRef<(() => void) | null>(null);
  const socketRef = React.useRef<Socket | null>(null);
  const connectingRef = React.useRef(false);
  const pathnameRef = React.useRef(pathname);
  pathnameRef.current = pathname;

  const stopRingtone = React.useCallback(() => {
    if (ringCleanupRef.current) {
      ringCleanupRef.current();
      ringCleanupRef.current = null;
    }
  }, []);

  const refreshNotifications = React.useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const json = await res.json();
      setNotifications(json.notifications || []);
      setUnreadCount(json.unreadCount ?? 0);
    } catch {
      // ignore when unauthenticated
    }
  }, []);

  const markAsRead = React.useCallback(async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
    );
    setUnreadCount((c) => Math.max(0, c - 1));
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    }).catch(() => {});
  }, []);

  const markAllRead = React.useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    }).catch(() => {});
  }, []);

  const connectIfAuthenticated = React.useCallback(async () => {
    if (socketRef.current || connectingRef.current) return;
    connectingRef.current = true;
    try {
      const meRes = await fetch("/api/auth/me", { cache: "no-store" });
      if (!meRes.ok) return;

      if (socketRef.current) return;
      await refreshNotifications();

      const externalSocketUrl = (
        process.env.NEXT_PUBLIC_SOCKET_URL || ""
      )
        .trim()
        .replace(/\/+$/, "");

      if (!externalSocketUrl) {
        // Check if custom Socket.IO server is mounted on same origin (not available on Vercel Serverless).
        const probe = await fetch("/socket.io/?EIO=4&transport=polling", {
          cache: "no-store",
        }).catch(() => null);
        if (!probe || !probe.ok) {
          return;
        }
      }

      const tokenRes = await fetch("/api/auth/socket-token", {
        cache: "no-store",
      }).catch(() => null);
      const tokenJson =
        tokenRes && tokenRes.ok ? await tokenRes.json().catch(() => null) : null;
      const authToken: string | undefined = tokenJson?.token;

      if (socketRef.current) return;

      const s = io(externalSocketUrl || undefined, {
        auth: authToken ? { token: authToken } : undefined,
        withCredentials: true,
        transports: externalSocketUrl
          ? ["polling", "websocket"]
          : ["websocket", "polling"],
      });

      s.on("connect", () => setConnected(true));
      s.on("disconnect", () => setConnected(false));
      s.on("connect_error", () => setConnected(false));

      s.on("notification:new", (notif: LiveNotification) => {
        setNotifications((prev) => [
          notif,
          ...prev.filter((p) => p._id !== notif._id),
        ]);
        setUnreadCount((c) => c + 1);
        toast({
          title: notif.title,
          description: notif.message,
          variant: "default",
        });
      });

      s.on("call:incoming", (payload: IncomingCallPayload) => {
        if (pathnameRef.current.startsWith(`/consultation/${payload.appointmentId}`)) {
          return;
        }
        setIncomingCall(payload);
        stopRingtone();
        ringCleanupRef.current = startRingtone();
      });

      s.on("call:missed", () => {
        stopRingtone();
        setIncomingCall(null);
      });

      s.on("call:ended", () => {
        stopRingtone();
        setIncomingCall(null);
      });

      socketRef.current = s;
      setSocket(s);
    } catch {
      // ignore connection check errors when unauthenticated
    } finally {
      connectingRef.current = false;
    }
  }, [refreshNotifications, stopRingtone, toast]);

  React.useEffect(() => {
    if (
      pathname.startsWith("/dashboard") ||
      pathname.startsWith("/consultation")
    ) {
      connectIfAuthenticated();
    }
  }, [pathname, connectIfAuthenticated]);

  // 5-second automatic notification sync when tab is visible
  React.useEffect(() => {
    if (
      !pathname.startsWith("/dashboard") &&
      !pathname.startsWith("/consultation")
    ) {
      return;
    }
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        refreshNotifications();
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [pathname, refreshNotifications]);

  React.useEffect(() => {
    const onLogin = () => {
      connectIfAuthenticated();
    };
    const onLogout = () => {
      stopRingtone();
      setIncomingCall(null);
      setNotifications([]);
      setUnreadCount(0);
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
        setSocket(null);
        setConnected(false);
      }
    };
    window.addEventListener("swasthya:login", onLogin);
    window.addEventListener("swasthya:logout", onLogout);
    return () => {
      window.removeEventListener("swasthya:login", onLogin);
      window.removeEventListener("swasthya:logout", onLogout);
      stopRingtone();
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [connectIfAuthenticated, stopRingtone]);

  function handleAcceptCall() {
    if (!incomingCall) return;
    stopRingtone();
    const targetId = incomingCall.appointmentId;
    socket?.emit("call:accept", { appointmentId: targetId });
    setIncomingCall(null);
    router.push(`/consultation/${targetId}`);
  }

  function handleDeclineCall() {
    if (!incomingCall) return;
    stopRingtone();
    socket?.emit("call:decline", { appointmentId: incomingCall.appointmentId });
    setIncomingCall(null);
  }

  return (
    <SocketContext.Provider
      value={{
        socket,
        connected,
        notifications,
        unreadCount,
        refreshNotifications,
        markAsRead,
        markAllRead,
      }}
    >
      {children}

      {incomingCall && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="incoming-call-title"
          className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm rounded-2xl border border-sky-200 bg-white p-6 text-center shadow-2xl animate-in fade-in zoom-in-95">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-teal-600 text-white shadow-lg ring-8 ring-sky-100 animate-pulse">
              {incomingCall.consultationType === "video" ? (
                <Video className="h-7 w-7" aria-hidden="true" />
              ) : (
                <Phone className="h-7 w-7" aria-hidden="true" />
              )}
            </div>
            <div className="mt-4 space-y-1">
              <Badge variant="teal">
                Incoming {incomingCall.consultationType} consultation
              </Badge>
              <h2
                id="incoming-call-title"
                className="pt-2 font-heading text-xl font-bold text-slate-900"
              >
                {incomingCall.doctorName}
              </h2>
              <p className="text-sm text-slate-600">
                {incomingCall.specialization} · {incomingCall.slot}
              </p>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <Button
                type="button"
                variant="destructive"
                onClick={handleDeclineCall}
                className="w-full"
              >
                <PhoneOff className="h-4 w-4" aria-hidden="true" />
                Decline
              </Button>
              <Button
                type="button"
                variant="teal"
                onClick={handleAcceptCall}
                className="w-full"
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
                Accept
              </Button>
            </div>
          </div>
        </div>
      )}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const ctx = React.useContext(SocketContext);
  if (!ctx) {
    throw new Error("useSocket must be used within a SocketProvider");
  }
  return ctx;
}
