import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { Doctor } from "@/models/Doctor";
import { Appointment } from "@/models/Appointment";
import { sanitizeText } from "@/lib/utils";
import { createAndEmitNotification, emitToRoom } from "@/lib/socket";

const statusSchema = z.object({
  status: z.enum(["confirmed", "rejected", "cancelled", "completed"]),
  consultationType: z.enum(["in-person", "video", "audio"]).optional(),
  rejectReason: z.string().trim().max(400).optional(),
  notes: z.string().trim().max(500).optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await requireRole(["doctor"]);
  if (auth.errorResponse) return auth.errorResponse;

  const body = await req.json();
  const parsed = statusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid appointment update payload." },
      { status: 400 }
    );
  }

  if (parsed.data.status === "rejected" && !parsed.data.rejectReason?.trim()) {
    return NextResponse.json(
      { error: "Please provide a reason for rejecting this appointment." },
      { status: 400 }
    );
  }

  await connectDB();
  const doctor = await Doctor.findOne({ userId: auth.user._id });
  if (!doctor) {
    return NextResponse.json({ error: "Doctor not found." }, { status: 404 });
  }

  const apt = await Appointment.findOne({
    _id: params.id,
    doctorId: doctor._id,
  });
  if (!apt) {
    return NextResponse.json(
      { error: "Appointment not found." },
      { status: 404 }
    );
  }

  apt.status = parsed.data.status;
  if (parsed.data.consultationType) {
    apt.consultationType = parsed.data.consultationType;
  }
  if (parsed.data.rejectReason) {
    apt.rejectReason = sanitizeText(parsed.data.rejectReason);
  }
  if (parsed.data.notes !== undefined) {
    apt.notes = sanitizeText(parsed.data.notes);
  }
  await apt.save();

  const eventPayload = {
    appointmentId: String(apt._id),
    status: apt.status,
    consultationType: apt.consultationType,
    rejectReason: apt.rejectReason || "",
  };

  emitToRoom(`user:${String(apt.userId)}`, "appointment:updated", eventPayload);
  emitToRoom(`doctor:${String(doctor._id)}`, "appointment:updated", eventPayload);
  emitToRoom(`user:${String(auth.user._id)}`, "appointment:updated", eventPayload);
  emitToRoom(`hospital:${String(apt.hospitalId)}`, "appointment:updated", eventPayload);

  const notifTitleMap: Record<string, string> = {
    confirmed: "Appointment Confirmed",
    rejected: "Appointment Declined",
    cancelled: "Appointment Cancelled",
    completed: "Consultation Completed",
  };

  const notifTypeMap = {
    confirmed: "appointment_confirmed",
    rejected: "appointment_rejected",
    cancelled: "appointment_cancelled",
    completed: "appointment_completed",
  } as const;

  const msg =
    apt.status === "confirmed"
      ? `${auth.user.name} confirmed your ${apt.consultationType} appointment on ${apt.date} at ${apt.slot}.`
      : apt.status === "rejected"
        ? `${auth.user.name} declined your appointment (${apt.date} ${apt.slot}). Reason: ${apt.rejectReason}`
        : apt.status === "completed"
          ? `Your consultation with ${auth.user.name} on ${apt.date} has been marked completed.`
          : `Your appointment on ${apt.date} at ${apt.slot} was cancelled.`;

  await createAndEmitNotification({
    userId: String(apt.userId),
    type: notifTypeMap[apt.status],
    title: notifTitleMap[apt.status],
    message: msg,
    link: "/dashboard/user?tab=appointments",
  });

  return NextResponse.json({
    message: `Appointment marked as ${apt.status}.`,
  });
}
