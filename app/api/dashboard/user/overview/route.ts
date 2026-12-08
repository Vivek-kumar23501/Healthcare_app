import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { Appointment } from "@/models/Appointment";
import { Prescription } from "@/models/Prescription";
import { MedicalReport } from "@/models/MedicalReport";
import "@/models/Doctor";
import "@/models/Hospital";
import "@/models/User";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireRole(["user"]);
  if (auth.errorResponse) return auth.errorResponse;

  await connectDB();
  const [appointments, prescriptions, reports] = await Promise.all([
    Appointment.find({ userId: auth.user._id })
      .populate({
        path: "doctorId",
        populate: { path: "userId", select: "name email phone" },
      })
      .populate("hospitalId", "name city address")
      .sort({ createdAt: -1 })
      .lean(),
    Prescription.find({ patientId: auth.user._id }).lean(),
    MedicalReport.find({ patientId: auth.user._id })
      .sort({ uploadedAt: -1 })
      .lean(),
  ]);

  const rxByAppointment = new Map(
    prescriptions.map((p) => [
      String(p.appointmentId),
      {
        _id: String(p._id),
        diagnosis: p.diagnosis,
        medicines: p.medicines,
        advice: p.advice,
        followUpDate: p.followUpDate || "",
        createdAt: p.createdAt,
      },
    ])
  );

  const formatted = appointments.map((apt) => {
    const doc = apt.doctorId as unknown as {
      _id?: string;
      specialization?: string;
      fee?: number;
      userId?: { name?: string };
    } | null;
    const hosp = apt.hospitalId as unknown as {
      name?: string;
      city?: string;
    } | null;
    return {
      _id: String(apt._id),
      date: apt.date,
      slot: apt.slot,
      reason: apt.reason,
      status: apt.status,
      consultationType: apt.consultationType || "in-person",
      meetingLink: apt.meetingLink || "",
      rejectReason: apt.rejectReason || "",
      callStatus: apt.callStatus || "idle",
      callStartedAt: apt.callStartedAt || null,
      callEndedAt: apt.callEndedAt || null,
      callDuration: apt.callDuration ?? 0,
      notes: apt.notes || "",
      doctorName: doc?.userId?.name || "Doctor",
      specialization: doc?.specialization || "",
      fee: doc?.fee ?? 0,
      hospitalName: hosp?.name || "Hospital",
      hospitalCity: hosp?.city || "",
      prescription: rxByAppointment.get(String(apt._id)) || null,
      createdAt: apt.createdAt,
    };
  });

  const upcomingCount = formatted.filter(
    (a) => a.status === "pending" || a.status === "confirmed"
  ).length;
  const completedCount = formatted.filter((a) => a.status === "completed").length;

  return NextResponse.json({
    profile: {
      id: String(auth.user._id),
      name: auth.user.name,
      email: auth.user.email,
      phone: auth.user.phone,
      gender: auth.user.gender || "",
      dob: auth.user.dob || "",
      bloodGroup: auth.user.bloodGroup || "",
      allergies: auth.user.allergies || "",
      chronicConditions: auth.user.chronicConditions || "",
    },
    vitals: [...(auth.user.vitals || [])].reverse(),
    reports: reports.map((r) => ({
      _id: String(r._id),
      title: r.title,
      category: r.category,
      fileName: r.fileName,
      fileUrl: r.fileUrl,
      mimeType: r.mimeType,
      fileSize: r.fileSize,
      uploadedAt: r.uploadedAt,
    })),
    stats: {
      totalAppointments: formatted.length,
      upcomingCount,
      completedCount,
      remindersCount: upcomingCount,
    },
    appointments: formatted,
  });
}
