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
import { generateInstantMeetingLink } from "@/lib/meeting";

const inviteSchema = z
  .object({
    meetingLink: z.string().trim().max(500).optional(),
  })
  .optional();

export async function POST(
  req: NextRequest,
  { params }: { params: { appointmentId: string } }
) {
  const auth = await requireRole(["doctor"]);
  if (auth.errorResponse) return auth.errorResponse;

  let parsedBody: { meetingLink?: string } | undefined;
  try {
    const raw = await req.text();
    if (raw.trim()) {
      const json = JSON.parse(raw);
      const parsed = inviteSchema.safeParse(json);
      if (!parsed.success) {
        return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
      }
      parsedBody = parsed.data;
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

  if (parsedBody?.meetingLink) {
    if (!/^https?:\/\/.+/i.test(parsedBody.meetingLink)) {
      return NextResponse.json(
        { error: "Meeting link must start with https:// or http://" },
        { status: 400 }
      );
    }
    apt.meetingLink = parsedBody.meetingLink;
  } else if (!apt.meetingLink || apt.meetingLink.includes("mirotalk")) {
    apt.meetingLink = generateInstantMeetingLink(
      String(apt._id),
      apt.consultationType
    );
  }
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
        meetingLink: apt.meetingLink,
      });
      emailSent = mailRes.sent;
      devPreview = mailRes.previewMode;
    } catch (mailErr) {
      console.warn("Failed to send consultation invite email:", mailErr);
    }
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const portalLink = `${baseUrl}/consultation/${String(apt._id)}`;

  await createAndEmitNotification({
    userId: String(apt.userId),
    type: "call_incoming",
    title: `${auth.user.name} is ready for your ${apt.consultationType} call`,
    message: `Join your consultation room for ${apt.date} (${apt.slot}).${emailSent ? " Meeting invite emailed to you." : ""}`,
    link: `/consultation/${String(apt._id)}`,
  });

  return NextResponse.json({
    message: emailSent
      ? "Meeting invite emailed to patient."
      : "Meeting room ready & patient notified.",
    meetingLink: apt.meetingLink,
    meetLink: apt.meetingLink || portalLink,
    portalLink,
    emailSent,
    devPreview,
  });
}
