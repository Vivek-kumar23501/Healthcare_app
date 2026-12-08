import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { Doctor } from "@/models/Doctor";
import { Appointment } from "@/models/Appointment";
import { User } from "@/models/User";
import { Hospital } from "@/models/Hospital";
import { sendConsultationInviteEmail } from "@/lib/mailer";
import { createAndEmitNotification } from "@/lib/socket";

const inviteSchema = z.object({
  meetingLink: z.string().trim().max(500).optional(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: { appointmentId: string } }
) {
  const auth = await requireRole(["doctor"]);
  if (auth.errorResponse) return auth.errorResponse;

  let bodyMeetingLink: string | undefined;
  try {
    const raw = await req.text();
    if (raw.trim()) {
      const parsed = inviteSchema.safeParse(JSON.parse(raw));
      if (!parsed.success) {
        return NextResponse.json(
          { error: "Invalid meeting link payload." },
          { status: 400 }
        );
      }
      bodyMeetingLink = parsed.data.meetingLink?.trim();
    }
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  await connectDB();
  const doctor = await Doctor.findOne({ userId: auth.user._id }).lean();
  if (!doctor) {
    return NextResponse.json({ error: "Doctor not found." }, { status: 404 });
  }

  const apt = await Appointment.findOne({
    _id: params.appointmentId,
    doctorId: doctor._id,
  });
  if (!apt) {
    return NextResponse.json(
      { error: "Appointment not found." },
      { status: 404 }
    );
  }

  if (apt.status !== "confirmed") {
    return NextResponse.json(
      { error: "Appointment must be confirmed before sending a call invite." },
      { status: 400 }
    );
  }

  const finalLink = bodyMeetingLink || apt.meetingLink || "";
  if (!finalLink || !/^https?:\/\/.+/i.test(finalLink)) {
    return NextResponse.json(
      {
        error:
          "Please paste your Google Meet link (created via meet.google.com/new) to invite the patient.",
      },
      { status: 400 }
    );
  }

  apt.meetingLink = finalLink;
  apt.callStatus = "active";
  apt.callStartedAt = apt.callStartedAt || new Date();
  await apt.save();

  const [patient, hospital] = await Promise.all([
    User.findById(apt.userId).select("name email").lean(),
    Hospital.findById(apt.hospitalId).select("name").lean(),
  ]);

  let emailSent = false;
  let devPreview = false;

  if (patient?.email) {
    try {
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
        meetingLink: finalLink,
      });
      emailSent = mailRes.sent;
      devPreview = mailRes.previewMode;
    } catch (mailErr) {
      console.warn("Failed to send Google Meet invite email:", mailErr);
    }
  }

  await createAndEmitNotification({
    userId: String(apt.userId),
    type: "call_incoming",
    title: `${auth.user.name} shared a Google Meet link`,
    message: `Join your ${apt.consultationType} consultation (${apt.date} ${apt.slot}) via Google Meet.`,
    link: finalLink,
  });

  return NextResponse.json({
    message: emailSent
      ? "Google Meet invitation emailed to patient."
      : "Google Meet link saved & patient notified (configure SMTP env vars to send email).",
    meetingLink: finalLink,
    meetLink: finalLink,
    emailSent,
    devPreview,
  });
}
