"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { ExternalLink, Phone, PhoneOff, Video } from "lucide-react";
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

interface IncomingInviteModal {
  notificationId: string;
  title: string;
  message: string;
  link: string;
}

interface SocketContextValue {
  socket: null;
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

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { toast } = useToast();

  const [notifications, setNotifications] = React.useState<LiveNotification[]>([]);
  const [unreadCount, setUnreadCount] = React.useState(0);
  const [incomingInvite, setIncomingInvite] =
    React.useState<IncomingInviteModal | null>(null);

  const hydratedRef = React.useRef(false);
  const seenIdsRef = React.useRef<Set<string>>(new Set());
  const pathnameRef = React.useRef(pathname);
  pathnameRef.current = pathname;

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

  const refreshNotifications = React.useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const json = await res.json();
      const list: LiveNotification[] = json.notifications || [];

      if (hydratedRef.current) {
        const newlyArrived = list.filter(
          (n) => !n.isRead && !seenIdsRef.current.has(n._id)
        );
        for (const n of newlyArrived) {
          toast({
            title: n.title,
            description: n.message,
            variant: "default",
          });
          if (
            n.type === "call_incoming" &&
            !pathnameRef.current.startsWith("/consultation/")
          ) {
            setIncomingInvite({
              notificationId: n._id,
              title: n.title,
              message: n.message,
              link: n.link,
            });
          }
        }
      }

      hydratedRef.current = true;
      for (const n of list) {
        seenIdsRef.current.add(n._id);
      }

      setNotifications(list);
      setUnreadCount(json.unreadCount ?? 0);
    } catch {
      // ignore when unauthenticated or transient offline
    }
  }, [toast]);

  // Initial load + 5-second automatic polling when visible
  React.useEffect(() => {
    if (
      !pathname.startsWith("/dashboard") &&
      !pathname.startsWith("/consultation")
    ) {
      return;
    }

    refreshNotifications();
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        refreshNotifications();
      }
    }, 5000);

    const onFocus = () => {
      if (document.visibilityState === "visible") {
        refreshNotifications();
      }
    };
    window.addEventListener("focus", onFocus);

    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [pathname, refreshNotifications]);

  React.useEffect(() => {
    const onLogin = () => {
      hydratedRef.current = false;
      seenIdsRef.current.clear();
      refreshNotifications();
    };
    const onLogout = () => {
      hydratedRef.current = false;
      seenIdsRef.current.clear();
      setIncomingInvite(null);
      setNotifications([]);
      setUnreadCount(0);
    };
    window.addEventListener("swasthya:login", onLogin);
    window.addEventListener("swasthya:logout", onLogout);
    return () => {
      window.removeEventListener("swasthya:login", onLogin);
      window.removeEventListener("swasthya:logout", onLogout);
    };
  }, [refreshNotifications]);

  function handleJoinInvite() {
    if (!incomingInvite) return;
    const { notificationId, link } = incomingInvite;
    setIncomingInvite(null);
    markAsRead(notificationId);
    if (link.startsWith("http://") || link.startsWith("https://")) {
      const opened = window.open(link, "_blank", "noopener,noreferrer");
      if (!opened) {
        window.location.assign(link);
      }
    } else if (link) {
      router.push(link);
    }
  }

  function handleDismissInvite() {
    if (!incomingInvite) return;
    const { notificationId } = incomingInvite;
    setIncomingInvite(null);
    markAsRead(notificationId);
  }

  return (
    <SocketContext.Provider
      value={{
        socket: null,
        connected: true,
        notifications,
        unreadCount,
        refreshNotifications,
        markAsRead,
        markAllRead,
      }}
    >
      {children}

      {incomingInvite && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="incoming-call-title"
          className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm rounded-2xl border border-sky-200 bg-white p-6 text-center shadow-2xl animate-in fade-in zoom-in-95">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-teal-600 text-white shadow-lg ring-8 ring-sky-100">
              {incomingInvite.title.toLowerCase().includes("video") ? (
                <Video className="h-7 w-7" aria-hidden="true" />
              ) : (
                <Phone className="h-7 w-7" aria-hidden="true" />
              )}
            </div>
            <div className="mt-4 space-y-1.5">
              <Badge variant="teal">Consultation Ready</Badge>
              <h2
                id="incoming-call-title"
                className="pt-1 font-heading text-lg font-bold text-slate-900"
              >
                {incomingInvite.title}
              </h2>
              <p className="text-sm text-slate-600">{incomingInvite.message}</p>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={handleDismissInvite}
                className="w-full"
              >
                <PhoneOff className="h-4 w-4" aria-hidden="true" />
                Later
              </Button>
              <Button
                type="button"
                variant="teal"
                onClick={handleJoinInvite}
                className="w-full"
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                Join Now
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
