import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { Doctor } from "@/models/Doctor";
import { Appointment } from "@/models/Appointment";
import { User } from "@/models/User";
import { Hospital } from "@/models/Hospital";
import { sendConsultationInviteEmail } from "@/lib/mailer";
import { createAndEmitNotification } from "@/lib/socket";

export async function POST(
  _req: NextRequest,
  { params }: { params: { appointmentId: string } }
) {
  const auth = await requireRole(["doctor"]);
  if (auth.errorResponse) return auth.errorResponse;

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
      });
      emailSent = mailRes.sent;
      devPreview = mailRes.previewMode;
    } catch (mailErr) {
      console.warn("Failed to send consultation invite email:", mailErr);
    }
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const roomLink = `${baseUrl}/consultation/${String(apt._id)}`;

  await createAndEmitNotification({
    userId: String(apt.userId),
    type: "call_incoming",
    title: `${auth.user.name} opened your ${apt.consultationType} call`,
    message: `Join directly now for ${apt.date} (${apt.slot}).`,
    link: `/consultation/${String(apt._id)}`,
  });

  return NextResponse.json({
    message: emailSent
      ? "Call link emailed and patient notified."
      : "Video/audio room ready & patient notified.",
    meetLink: roomLink,
    emailSent,
    devPreview,
  });
}
