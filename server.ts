import fs from "fs";
import path from "path";
import http from "http";
import next from "next";
import { Server as SocketIOServer, type Socket } from "socket.io";
import { AUTH_COOKIE_NAME, verifyAuthToken, type UserRole } from "./lib/jwt";

function parseCookies(header: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}
import { connectDB } from "./lib/db";
import { User } from "./models/User";
import { Doctor } from "./models/Doctor";
import { Hospital } from "./models/Hospital";
import { Appointment } from "./models/Appointment";
import { ChatMessage } from "./models/ChatMessage";
import { createAndEmitNotification, setIO } from "./lib/socket";
import { isWithinCallWindow } from "./lib/call-window";

function loadEnvFile(filename: string) {
  const filePath = path.resolve(process.cwd(), filename);
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvFile(".env.local");
loadEnvFile(".env");

const isProdArg = process.argv.includes("--prod");
const socketOnly = process.argv.includes("--socket-only");
const dev = !isProdArg && process.env.NODE_ENV !== "production";
const hostname = process.env.HOSTNAME || (dev ? "localhost" : "0.0.0.0");
const port = Number(process.env.PORT || 3000);

function isAllowedOrigin(origin?: string): boolean {
  if (!origin) return true;
  if (
    origin.startsWith("http://localhost:") ||
    origin.startsWith("http://127.0.0.1:")
  ) {
    return true;
  }

  const configured = [
    process.env.NEXT_PUBLIC_APP_URL || "",
    ...(process.env.ALLOWED_ORIGINS || "").split(","),
  ]
    .map((s) => s.trim().replace(/\/+$/, ""))
    .filter(Boolean);

  if (configured.includes(origin.replace(/\/+$/, ""))) {
    return true;
  }

  // Allow configured Vercel deployments and smartcare preview/production domains
  if (
    origin === "https://smartcare-flax-one.vercel.app" ||
    /^https:\/\/smartcare[a-z0-9-]*\.vercel\.app$/i.test(origin)
  ) {
    return true;
  }

  return configured.length === 0 && /^https:\/\/[a-z0-9.-]+\.vercel\.app$/i.test(origin);
}

interface SocketUserData {
  userId: string;
  role: UserRole;
  name: string;
  email: string;
  doctorId?: string;
  hospitalId?: string;
}

const ringTimers = new Map<string, NodeJS.Timeout>();

function clearRingTimer(appointmentId: string) {
  const t = ringTimers.get(appointmentId);
  if (t) {
    clearTimeout(t);
    ringTimers.delete(appointmentId);
  }
}

async function verifyParticipant(
  appointmentId: string,
  userId: string,
  role: UserRole
) {
  if (!appointmentId || !/^[0-9a-fA-F]{24}$/.test(appointmentId)) {
    return null;
  }
  await connectDB();
  const apt = await Appointment.findById(appointmentId);
  if (!apt) return null;

  const doctor = await Doctor.findById(apt.doctorId).populate("userId", "name");
  if (!doctor) return null;

  const patientUserId = String(apt.userId);
  const doctorUserId = String(
    (doctor.userId as unknown as { _id?: unknown })?._id ?? doctor.userId
  );
  const doctorName =
    (doctor.userId as unknown as { name?: string })?.name || "Doctor";

  const isPatient = role === "user" && userId === patientUserId;
  const isDoctor = role === "doctor" && userId === doctorUserId;

  if (!isPatient && !isDoctor) return null;

  return {
    apt,
    doctor,
    doctorName,
    patientUserId,
    doctorUserId,
    isPatient,
    isDoctor,
  };
}

async function bootstrap() {
  let handle: ReturnType<ReturnType<typeof next>["getRequestHandler"]> | null =
    null;

  if (!socketOnly) {
    const app = next({ dev, hostname, port });
    handle = app.getRequestHandler();
    await app.prepare();
  }

  let io: SocketIOServer;

  const applyHttpCors = (
    req: http.IncomingMessage,
    res: http.ServerResponse
  ) => {
    const origin = req.headers.origin;
    if (origin && isAllowedOrigin(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Access-Control-Allow-Credentials", "true");
      res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
      res.setHeader(
        "Access-Control-Allow-Headers",
        "Content-Type, Authorization, x-socket-secret"
      );
      res.setHeader("Vary", "Origin");
    }
  };

  const server = http.createServer((req, res) => {
    applyHttpCors(req, res);

    if (req.method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }

    const reqUrl = (req.url || "").split("?")[0];
    if (reqUrl === "/health") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          ok: true,
          mode: socketOnly ? "socket-only" : dev ? "dev" : "production",
        })
      );
      return;
    }

    if (reqUrl === "/internal/emit" && req.method === "POST") {
      const expected = (
        process.env.SOCKET_BRIDGE_SECRET ||
        process.env.JWT_SECRET ||
        ""
      ).trim();
      const provided = String(req.headers["x-socket-secret"] || "").trim();
      if (!expected || provided !== expected) {
        res.writeHead(401, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Unauthorized" }));
        return;
      }

      let body = "";
      let bytes = 0;
      req.on("data", (chunk: Buffer) => {
        bytes += chunk.length;
        if (bytes <= 1024 * 1024) {
          body += chunk.toString("utf8");
        }
      });
      req.on("end", () => {
        try {
          const parsed = JSON.parse(body || "{}");
          if (parsed.room && parsed.event && io) {
            io.to(String(parsed.room)).emit(String(parsed.event), parsed.payload);
          }
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ ok: true }));
        } catch {
          res.writeHead(400, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: "Invalid JSON payload" }));
        }
      });
      return;
    }

    if (handle) {
      handle(req, res);
    } else {
      res.writeHead(404, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Not Found" }));
    }
  });

  io = new SocketIOServer(server, {
    cors: {
      origin: (origin, callback) => {
        if (isAllowedOrigin(origin)) {
          callback(null, true);
        } else {
          callback(new Error(`Origin not allowed by CORS: ${origin}`));
        }
      },
      credentials: true,
      methods: ["GET", "POST"],
      allowedHeaders: ["Content-Type", "Authorization"],
    },
  });

  setIO(io);

  io.use(async (socket, nextMiddleware) => {
    try {
      const cookieHeader = socket.handshake.headers.cookie || "";
      const parsedCookies = parseCookies(cookieHeader);
      const authHeader = String(socket.handshake.headers.authorization || "");
      const bearerToken = authHeader.startsWith("Bearer ")
        ? authHeader.slice(7).trim()
        : "";
      const handshakeAuthToken =
        typeof socket.handshake.auth?.token === "string"
          ? socket.handshake.auth.token
          : "";

      const token =
        handshakeAuthToken ||
        bearerToken ||
        parsedCookies[AUTH_COOKIE_NAME];

      if (!token) {
        return nextMiddleware(new Error("Authentication required"));
      }

      const session = await verifyAuthToken(token);
      if (!session) {
        return nextMiddleware(new Error("Invalid or expired session"));
      }

      await connectDB();
      const user = await User.findById(session.sub).select("name email role isActive");
      if (!user || !user.isActive || user.role !== session.role) {
        return nextMiddleware(new Error("Account inactive or unauthorized"));
      }

      const userData: SocketUserData = {
        userId: String(user._id),
        role: user.role,
        name: user.name,
        email: user.email,
      };

      if (user.role === "doctor") {
        const doc = await Doctor.findOne({ userId: user._id }).select("_id");
        if (doc) userData.doctorId = String(doc._id);
      } else if (user.role === "hospital") {
        const hosp = await Hospital.findOne({ userId: user._id }).select("_id");
        if (hosp) userData.hospitalId = String(hosp._id);
      }

      socket.data.user = userData;
      return nextMiddleware();
    } catch (err) {
      console.error("Socket auth error:", err);
      return nextMiddleware(new Error("Unauthorized"));
    }
  });

  io.on("connection", (socket: Socket) => {
    const user = socket.data.user as SocketUserData;

    socket.join(`user:${user.userId}`);
    if (user.role === "doctor" && user.doctorId) {
      socket.join(`doctor:${user.doctorId}`);
    }
    if (user.role === "hospital" && user.hospitalId) {
      socket.join(`hospital:${user.hospitalId}`);
    }

    socket.on("call:join", async ({ appointmentId }: { appointmentId: string }) => {
      try {
        const info = await verifyParticipant(
          appointmentId,
          user.userId,
          user.role
        );
        if (!info) {
          socket.emit("call:error", {
            message: "Unauthorized to join this consultation room.",
          });
          return;
        }
        const room = `call:${appointmentId}`;
        socket.join(room);
        const socketsInRoom = await io.in(room).fetchSockets();
        const peerPresent = socketsInRoom.some((s) => s.id !== socket.id);

        socket.emit("call:room-state", {
          appointmentId,
          participantCount: socketsInRoom.length,
          peerPresent,
        });

        socket.to(room).emit("call:peer-joined", {
          role: user.role,
          name: user.name,
        });

        if (peerPresent && info.apt.callStatus !== "active") {
          info.apt.callStatus = "active";
          info.apt.callStartedAt = info.apt.callStartedAt || new Date();
          await info.apt.save();
          clearRingTimer(appointmentId);
        }
      } catch (err) {
        console.error("call:join error:", err);
      }
    });

    socket.on("call:start", async ({ appointmentId }: { appointmentId: string }) => {
      try {
        const info = await verifyParticipant(
          appointmentId,
          user.userId,
          user.role
        );
        if (!info || !info.isDoctor) {
          socket.emit("call:error", {
            message: "Only the assigned doctor can start this call.",
          });
          return;
        }
        if (
          info.apt.status !== "confirmed" ||
          (info.apt.consultationType !== "video" &&
            info.apt.consultationType !== "audio")
        ) {
          socket.emit("call:error", {
            message:
              "Appointment must be confirmed for video or audio consultation.",
          });
          return;
        }

        const win = isWithinCallWindow(info.apt.date, info.apt.slot);
        if (!win.allowed) {
          socket.emit("call:error", { message: win.reason });
          return;
        }

        info.apt.callStatus = "ringing";
        await info.apt.save();

        const room = `call:${appointmentId}`;
        socket.join(room);

        io.to(`user:${info.patientUserId}`).emit("call:incoming", {
          appointmentId,
          doctorName: info.doctorName,
          specialization: info.doctor.specialization,
          consultationType: info.apt.consultationType,
          date: info.apt.date,
          slot: info.apt.slot,
        });

        await createAndEmitNotification({
          userId: info.patientUserId,
          type: "call_incoming",
          title: `Incoming ${info.apt.consultationType} call`,
          message: `${info.doctorName} is calling for your ${info.apt.slot} consultation.`,
          link: `/consultation/${appointmentId}`,
        });

        clearRingTimer(appointmentId);
        const timer = setTimeout(async () => {
          try {
            await connectDB();
            const current = await Appointment.findById(appointmentId);
            if (!current || current.callStatus !== "ringing") return;
            current.callStatus = "missed";
            await current.save();

            io.to(room).emit("call:missed", { appointmentId });
            io.to(`user:${info.patientUserId}`).emit("call:missed", {
              appointmentId,
            });
            io.to(`user:${info.doctorUserId}`).emit("call:missed", {
              appointmentId,
            });

            await createAndEmitNotification({
              userId: info.patientUserId,
              type: "call_missed",
              title: "Missed teleconsultation call",
              message: `You missed a ${current.consultationType} call from ${info.doctorName}.`,
              link: "/dashboard/user",
            });
          } catch (err) {
            console.error("call:missed timer error:", err);
          } finally {
            ringTimers.delete(appointmentId);
          }
        }, 40000);

        ringTimers.set(appointmentId, timer);
      } catch (err) {
        console.error("call:start error:", err);
      }
    });

    socket.on("call:accept", async ({ appointmentId }: { appointmentId: string }) => {
      try {
        const info = await verifyParticipant(
          appointmentId,
          user.userId,
          user.role
        );
        if (!info || !info.isPatient) return;

        clearRingTimer(appointmentId);
        info.apt.callStatus = "active";
        info.apt.callStartedAt = info.apt.callStartedAt || new Date();
        await info.apt.save();

        const room = `call:${appointmentId}`;
        socket.join(room);
        io.to(room).emit("call:accepted", {
          appointmentId,
          patientName: user.name,
        });
        io.to(`user:${info.doctorUserId}`).emit("call:accepted", {
          appointmentId,
          patientName: user.name,
        });
      } catch (err) {
        console.error("call:accept error:", err);
      }
    });

    socket.on("call:decline", async ({ appointmentId }: { appointmentId: string }) => {
      try {
        const info = await verifyParticipant(
          appointmentId,
          user.userId,
          user.role
        );
        if (!info || !info.isPatient) return;

        clearRingTimer(appointmentId);
        info.apt.callStatus = "declined";
        await info.apt.save();

        const room = `call:${appointmentId}`;
        io.to(room).emit("call:declined", {
          appointmentId,
          patientName: user.name,
        });
        io.to(`user:${info.doctorUserId}`).emit("call:declined", {
          appointmentId,
          patientName: user.name,
        });
      } catch (err) {
        console.error("call:decline error:", err);
      }
    });

    socket.on(
      "call:offer",
      async ({
        appointmentId,
        sdp,
      }: {
        appointmentId: string;
        sdp: RTCSessionDescriptionInit;
      }) => {
        const room = `call:${appointmentId}`;
        if (!socket.rooms.has(room)) {
          const info = await verifyParticipant(appointmentId, user.userId, user.role);
          if (!info) return;
          socket.join(room);
        }
        socket.to(room).emit("call:offer", { appointmentId, sdp });
      }
    );

    socket.on(
      "call:answer",
      async ({
        appointmentId,
        sdp,
      }: {
        appointmentId: string;
        sdp: RTCSessionDescriptionInit;
      }) => {
        const room = `call:${appointmentId}`;
        if (!socket.rooms.has(room)) {
          const info = await verifyParticipant(appointmentId, user.userId, user.role);
          if (!info) return;
          socket.join(room);
        }
        socket.to(room).emit("call:answer", { appointmentId, sdp });
      }
    );

    socket.on(
      "call:ice-candidate",
      async ({
        appointmentId,
        candidate,
      }: {
        appointmentId: string;
        candidate: RTCIceCandidateInit;
      }) => {
        const room = `call:${appointmentId}`;
        if (!socket.rooms.has(room)) {
          const info = await verifyParticipant(appointmentId, user.userId, user.role);
          if (!info) return;
          socket.join(room);
        }
        socket.to(room).emit("call:ice-candidate", { appointmentId, candidate });
      }
    );

    socket.on("call:end", async ({ appointmentId }: { appointmentId: string }) => {
      try {
        const info = await verifyParticipant(
          appointmentId,
          user.userId,
          user.role
        );
        if (!info) return;

        clearRingTimer(appointmentId);
        const now = new Date();
        const duration = info.apt.callStartedAt
          ? Math.max(
              1,
              Math.round((now.getTime() - info.apt.callStartedAt.getTime()) / 1000)
            )
          : 0;

        info.apt.callEndedAt = now;
        info.apt.callDuration = duration;
        info.apt.callStatus =
          info.apt.callStatus === "ringing" ? "missed" : "completed";
        await info.apt.save();

        const room = `call:${appointmentId}`;
        const payload = {
          appointmentId,
          duration,
          callStatus: info.apt.callStatus,
          endedByRole: user.role,
        };
        io.to(room).emit("call:ended", payload);
        io.to(`user:${info.patientUserId}`).emit("call:ended", payload);
        io.to(`user:${info.doctorUserId}`).emit("call:ended", payload);

        const otherUserId = info.isDoctor
          ? info.patientUserId
          : info.doctorUserId;
        await createAndEmitNotification({
          userId: otherUserId,
          type: "call_ended",
          title: "Consultation call ended",
          message: `Teleconsultation ended (${duration}s).`,
          link:
            info.isDoctor
              ? `/dashboard/user`
              : `/consultation/${appointmentId}`,
        });
      } catch (err) {
        console.error("call:end error:", err);
      }
    });

    socket.on(
      "chat:send",
      async ({
        appointmentId,
        text,
      }: {
        appointmentId: string;
        text: string;
      }) => {
        try {
          const clean = String(text || "").replace(/[<>]/g, "").trim();
          if (!clean || clean.length > 1000) return;

          const info = await verifyParticipant(
            appointmentId,
            user.userId,
            user.role
          );
          if (!info) return;

          const saved = await ChatMessage.create({
            appointmentId: info.apt._id,
            senderId: user.userId,
            senderRole: user.role,
            senderName: user.name,
            text: clean,
          });

          const room = `call:${appointmentId}`;
          io.to(room).emit("chat:message", {
            _id: String(saved._id),
            appointmentId,
            senderId: user.userId,
            senderRole: user.role,
            senderName: user.name,
            text: saved.text,
            createdAt: saved.createdAt,
          });
        } catch (err) {
          console.error("chat:send error:", err);
        }
      }
    );
  });

  server.listen(port, () => {
    console.log(
      `> Swasthya Kavach ready on http://${hostname}:${port} (${
        socketOnly ? "socket-only" : dev ? "dev" : "production"
      } + Socket.IO)`
    );
  });
}

bootstrap().catch((err) => {
  console.error("Failed to start custom server:", err);
  process.exit(1);
});
