import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { Doctor } from "@/models/Doctor";
import { Appointment } from "@/models/Appointment";
import { User } from "@/models/User";
import { Hospital } from "@/models/Hospital";
import { sanitizeText } from "@/lib/utils";
import { createAndEmitNotification } from "@/lib/socket";
import { sendConsultationInviteEmail } from "@/lib/mailer";
import { generateInstantMeetingLink } from "@/lib/meeting";

const statusSchema = z.object({
  status: z.enum(["confirmed", "rejected", "cancelled", "completed"]),
  consultationType: z.enum(["in-person", "video", "audio"]).optional(),
  meetingLink: z.string().trim().max(500).optional(),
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
  if (parsed.data.meetingLink) {
    if (!/^https?:\/\/.+/i.test(parsed.data.meetingLink)) {
      return NextResponse.json(
        { error: "Meeting link must start with https:// or http://" },
        { status: 400 }
      );
    }
    apt.meetingLink = parsed.data.meetingLink;
  }
  if (
    apt.status === "confirmed" &&
    (apt.consultationType === "video" || apt.consultationType === "audio") &&
    !apt.meetingLink
  ) {
    apt.meetingLink = generateInstantMeetingLink(
      String(apt._id),
      apt.consultationType
    );
  }
  if (parsed.data.rejectReason) {
    apt.rejectReason = sanitizeText(parsed.data.rejectReason);
  }
  if (parsed.data.notes !== undefined) {
    apt.notes = sanitizeText(parsed.data.notes);
  }
  await apt.save();

  let emailSent = false;
  let devPreview = false;

  if (apt.status === "confirmed") {
    try {
      const [patient, hospital] = await Promise.all([
        User.findById(apt.userId).select("name email").lean(),
        Hospital.findById(apt.hospitalId).select("name").lean(),
      ]);
      if (patient?.email) {
        const mailRes = await sendConsultationInviteEmail({
          to: patient.email,
          patientName: patient.name || "Patient",
          doctorName: auth.user.name,
          specialization: doctor.specialization,
          hospitalName: hospital?.name || "Swasthya Kavach Partner Hospital",
          date: apt.date,
          slot: apt.slot,
          consultationType: apt.consultationType,
          appointmentId: String(apt._id),
          meetingLink: apt.meetingLink,
        });
        emailSent = mailRes.sent;
        devPreview = mailRes.previewMode;
      }
    } catch (mailErr) {
      console.warn("Failed to send consultation invite email:", mailErr);
    }
  }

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

  const isTele =
    apt.consultationType === "video" || apt.consultationType === "audio";

  const msg =
    apt.status === "confirmed"
      ? `${auth.user.name} confirmed your ${apt.consultationType} appointment on ${apt.date} at ${apt.slot}.${isTele ? " Join link emailed to you!" : ""}`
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
    link:
      apt.status === "confirmed" && isTele
        ? `/consultation/${String(apt._id)}`
        : "/dashboard/user?tab=appointments",
  });

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  return NextResponse.json({
    message:
      apt.status === "confirmed" && isTele
        ? "Appointment confirmed & meeting invite emailed to patient."
        : `Appointment marked as ${apt.status}.`,
    meetLink: isTele ? apt.meetingLink || `${baseUrl}/consultation/${String(apt._id)}` : undefined,
    meetingLink: isTele ? apt.meetingLink : undefined,
    portalLink: isTele ? `${baseUrl}/consultation/${String(apt._id)}` : undefined,
    emailSent,
    devPreview,
  });
}
