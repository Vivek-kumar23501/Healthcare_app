import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { Appointment } from "@/models/Appointment";
import { Doctor } from "@/models/Doctor";
import { ChatMessage } from "@/models/ChatMessage";
import { Prescription } from "@/models/Prescription";
import { buildVdoJoinUrl } from "@/lib/vdo";
import "@/models/User";
import "@/models/Hospital";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: { appointmentId: string } }
) {
  const auth = await requireRole(["user", "doctor"]);
  if (auth.errorResponse) return auth.errorResponse;

  const { appointmentId } = params;
  if (!/^[0-9a-fA-F]{24}$/.test(appointmentId)) {
    return NextResponse.json({ error: "Invalid appointment ID." }, { status: 400 });
  }

  await connectDB();
  const apt = await Appointment.findById(appointmentId)
    .populate("userId", "name email phone")
    .populate("hospitalId", "name city");

  if (!apt) {
    return NextResponse.json({ error: "Appointment not found." }, { status: 404 });
  }

  const doctor = await Doctor.findById(apt.doctorId)
    .populate("userId", "name email")
    .lean();
  if (!doctor) {
    return NextResponse.json({ error: "Doctor not found." }, { status: 404 });
  }

  const patientObj = apt.userId as unknown as {
    _id?: unknown;
    name?: string;
    email?: string;
  };
  const docUserObj = doctor.userId as unknown as {
    _id?: unknown;
    name?: string;
    email?: string;
  };

  const patientUserId = String(patientObj?._id || apt.userId);
  const doctorUserId = String(docUserObj?._id || doctor.userId);
  const callerId = String(auth.user._id);

  const isAuthorized =
    (auth.user.role === "user" && callerId === patientUserId) ||
    (auth.user.role === "doctor" && callerId === doctorUserId);

  if (!isAuthorized) {
    return NextResponse.json(
      { error: "Forbidden: you are not a participant of this consultation." },
      { status: 403 }
    );
  }

  if (apt.status === "confirmed" && (apt.callStatus === "idle" || apt.callStatus === "ringing")) {
    apt.callStatus = "active";
    apt.callStartedAt = apt.callStartedAt || new Date();
    await apt.save();
  }

  const [messages, prescription] = await Promise.all([
    ChatMessage.find({ appointmentId: apt._id }).sort({ createdAt: 1 }).lean(),
    Prescription.findOne({ appointmentId: apt._id }).lean(),
  ]);

  const hosp = apt.hospitalId as unknown as { name?: string; city?: string } | null;
  const vdoUrl = buildVdoJoinUrl({
    appointmentId: String(apt._id),
    role: auth.user.role === "doctor" ? "doctor" : "user",
    participantName: auth.user.name,
    consultationType: apt.consultationType,
  });

  return NextResponse.json({
    role: auth.user.role,
    vdoUrl,
    appointment: {
      _id: String(apt._id),
      patientId: patientUserId,
      patientName: patientObj?.name || "Patient",
      doctorId: String(doctor._id),
      doctorName: docUserObj?.name || "Doctor",
      specialization: doctor.specialization,
      hospitalName: hosp?.name || "Hospital",
      date: apt.date,
      slot: apt.slot,
      reason: apt.reason,
      status: apt.status,
      consultationType: apt.consultationType,
      callStatus: apt.callStatus,
      callStartedAt: apt.callStartedAt,
      callEndedAt: apt.callEndedAt,
      callDuration: apt.callDuration ?? 0,
    },
    messages: messages.map((m) => ({
      _id: String(m._id),
      senderId: String(m.senderId),
      senderRole: m.senderRole,
      senderName: m.senderName,
      text: m.text,
      createdAt: m.createdAt,
    })),
    prescription: prescription
      ? {
          _id: String(prescription._id),
          diagnosis: prescription.diagnosis,
          medicines: prescription.medicines,
          advice: prescription.advice,
          followUpDate: prescription.followUpDate || "",
          createdAt: prescription.createdAt,
        }
      : null,
  });
}
