import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { Appointment } from "@/models/Appointment";
import { Doctor } from "@/models/Doctor";
import { CallSignal } from "@/models/CallSignal";

export const dynamic = "force-dynamic";

const signalPostSchema = z.object({
  type: z.enum(["join", "offer", "answer", "ice", "end"]),
  senderTabId: z.string().trim().min(4).max(80),
  targetTabId: z.string().trim().max(80).optional(),
  payload: z.unknown().optional(),
});

async function authorizeParticipant(appointmentId: string) {
  const auth = await requireRole(["user", "doctor"]);
  if (auth.errorResponse) return { errorResponse: auth.errorResponse, auth: null, apt: null };

  if (!/^[0-9a-fA-F]{24}$/.test(appointmentId)) {
    return {
      errorResponse: NextResponse.json({ error: "Invalid appointment ID." }, { status: 400 }),
      auth: null,
      apt: null,
    };
  }

  await connectDB();
  const apt = await Appointment.findById(appointmentId);
  if (!apt) {
    return {
      errorResponse: NextResponse.json({ error: "Appointment not found." }, { status: 404 }),
      auth: null,
      apt: null,
    };
  }

  const doctor = await Doctor.findById(apt.doctorId).lean();
  const callerId = String(auth.user._id);
  const allowed =
    (auth.user.role === "user" && String(apt.userId) === callerId) ||
    (auth.user.role === "doctor" && doctor && String(doctor.userId) === callerId);

  if (!allowed) {
    return {
      errorResponse: NextResponse.json({ error: "Forbidden." }, { status: 403 }),
      auth: null,
      apt: null,
    };
  }

  return { errorResponse: null, auth, apt };
}

export async function GET(
  req: NextRequest,
  { params }: { params: { appointmentId: string } }
) {
  const check = await authorizeParticipant(params.appointmentId);
  if (check.errorResponse || !check.auth || !check.apt) return check.errorResponse!;

  const { auth, apt } = check;
  const tabId = req.nextUrl.searchParams.get("tabId") || "";
  const afterId = req.nextUrl.searchParams.get("afterId") || "";

  const peerRole = auth.user.role === "doctor" ? "user" : "doctor";

  if (!afterId) {
    // Initial poll: check if peer joined within the last 2 minutes so join order doesn't matter
    const recentCutoff = new Date(Date.now() - 120_000);
    const latestJoin = await CallSignal.findOne({
      appointmentId: apt._id,
      senderRole: peerRole,
      type: "join",
      createdAt: { $gte: recentCutoff },
    })
      .sort({ _id: -1 })
      .lean();

    const latestDoc = await CallSignal.findOne({
      appointmentId: apt._id,
    })
      .sort({ _id: -1 })
      .select("_id")
      .lean();

    return NextResponse.json({
      signals: latestJoin
        ? [
            {
              _id: String(latestJoin._id),
              senderRole: latestJoin.senderRole,
              senderTabId: latestJoin.senderTabId,
              targetTabId: latestJoin.targetTabId || "",
              type: latestJoin.type,
              payload: latestJoin.payload ?? null,
            },
          ]
        : [],
      cursor: latestDoc ? String(latestDoc._id) : "",
    });
  }

  const query: Record<string, unknown> = {
    appointmentId: apt._id,
    senderRole: peerRole,
  };

  if (mongoose.Types.ObjectId.isValid(afterId)) {
    query._id = { $gt: new mongoose.Types.ObjectId(afterId) };
  }

  if (tabId) {
    query.$or = [
      { targetTabId: { $exists: false } },
      { targetTabId: "" },
      { targetTabId: tabId },
    ];
  }

  const docs = await CallSignal.find(query).sort({ _id: 1 }).limit(100).lean();
  const nextCursor =
    docs.length > 0 ? String(docs[docs.length - 1]._id) : afterId;

  return NextResponse.json({
    signals: docs.map((d) => ({
      _id: String(d._id),
      senderRole: d.senderRole,
      senderTabId: d.senderTabId,
      targetTabId: d.targetTabId || "",
      type: d.type,
      payload: d.payload ?? null,
    })),
    cursor: nextCursor,
  });
}

export async function POST(
  req: NextRequest,
  { params }: { params: { appointmentId: string } }
) {
  const check = await authorizeParticipant(params.appointmentId);
  if (check.errorResponse || !check.auth || !check.apt) return check.errorResponse!;

  const body = await req.json();
  const parsed = signalPostSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid signal payload." },
      { status: 400 }
    );
  }

  const { auth, apt } = check;
  const { type, senderTabId, targetTabId, payload } = parsed.data;

  if (type === "join") {
    if (apt.callStatus === "idle" || apt.callStatus === "ringing") {
      apt.callStatus = "active";
      apt.callStartedAt = apt.callStartedAt || new Date();
      await apt.save();
    }
  } else if (type === "end") {
    apt.callStatus = "completed";
    apt.callEndedAt = new Date();
    const durationVal = Number(
      (payload as { duration?: number } | undefined)?.duration ?? 0
    );
    if (!Number.isNaN(durationVal) && durationVal >= 0) {
      apt.callDuration = Math.round(durationVal);
    }
    await apt.save();
  }

  const doc = await CallSignal.create({
    appointmentId: apt._id,
    senderId: auth.user._id,
    senderRole: auth.user.role,
    senderTabId,
    targetTabId: targetTabId || undefined,
    type,
    payload,
  });

  return NextResponse.json({ signalId: String(doc._id) }, { status: 201 });
}
