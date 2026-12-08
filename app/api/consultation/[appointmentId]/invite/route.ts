import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { Doctor } from "@/models/Doctor";
import { Appointment } from "@/models/Appointment";
import { User } from "@/models/User";
import { Hospital } from "@/models/Hospital";
import { sendConsultationInviteEmail } from "@/lib/mailer";
import { createAndEmitNotification, emitToRoom } from "@/lib/socket";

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
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const meetLink = `${baseUrl}/consultation/${String(apt._id)}`;

  emitToRoom(`user:${String(apt.userId)}`, "call:incoming", {
    appointmentId: String(apt._id),
    doctorName: auth.user.name,
    specialization: doctor.specialization,
    consultationType: apt.consultationType,
    date: apt.date,
    slot: apt.slot,
    meetLink,
  });

  await createAndEmitNotification({
    userId: String(apt.userId),
    type: "call_incoming",
    title: `${auth.user.name} is ready for your ${apt.consultationType} call`,
    message: `Join directly using your consultation link for ${apt.date} (${apt.slot}).`,
    link: `/consultation/${String(apt._id)}`,
  });

  return NextResponse.json({
    message: "Consultation invite emailed and sent live to patient.",
    meetLink,
    emailSent,
    devPreview,
  });
}
