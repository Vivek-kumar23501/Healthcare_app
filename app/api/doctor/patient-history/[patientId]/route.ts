import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { Doctor } from "@/models/Doctor";
import { Appointment } from "@/models/Appointment";
import { User } from "@/models/User";
import { Prescription } from "@/models/Prescription";
import { MedicalReport } from "@/models/MedicalReport";
import { AccessLog } from "@/models/AccessLog";
import "@/models/Hospital";

export const dynamic = "force-dynamic";

function computeAge(dob?: string): number | null {
  if (!dob) return null;
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age >= 0 ? age : null;
}

export async function GET(
  req: NextRequest,
  { params }: { params: { patientId: string } }
) {
  const auth = await requireRole(["doctor"]);
  if (auth.errorResponse) return auth.errorResponse;

  const { patientId } = params;
  if (!/^[0-9a-fA-F]{24}$/.test(patientId)) {
    return NextResponse.json({ error: "Invalid patient ID." }, { status: 400 });
  }

  await connectDB();
  const doctor = await Doctor.findOne({ userId: auth.user._id }).lean();
  if (!doctor) {
    return NextResponse.json({ error: "Doctor not found." }, { status: 404 });
  }

  // Enforce strict doctor-patient relationship check
  const qualifyingAppointment = await Appointment.findOne({
    doctorId: doctor._id,
    userId: patientId,
    status: { $in: ["pending", "confirmed", "completed"] },
  })
    .sort({ createdAt: -1 })
    .lean();

  if (!qualifyingAppointment) {
    return NextResponse.json(
      {
        error:
          "Forbidden: you may only view medical history for patients with an active or completed appointment with you.",
      },
      { status: 403 }
    );
  }

  const requestedAptId = new URL(req.url).searchParams.get("appointmentId");
  const auditAptId =
    requestedAptId && /^[0-9a-fA-F]{24}$/.test(requestedAptId)
      ? requestedAptId
      : String(qualifyingAppointment._id);

  await AccessLog.create({
    doctorId: doctor._id,
    patientId,
    appointmentId: auditAptId,
    at: new Date(),
  });

  const [patient, appointments, prescriptions, reports] = await Promise.all([
    User.findById(patientId).select("-passwordHash").lean(),
    Appointment.find({ userId: patientId })
      .populate({
        path: "doctorId",
        populate: { path: "userId", select: "name" },
      })
      .populate("hospitalId", "name city")
      .sort({ createdAt: -1 })
      .lean(),
    Prescription.find({ patientId })
      .populate({
        path: "doctorId",
        populate: { path: "userId", select: "name" },
      })
      .sort({ createdAt: -1 })
      .lean(),
    MedicalReport.find({ patientId }).sort({ uploadedAt: -1 }).lean(),
  ]);

  if (!patient) {
    return NextResponse.json({ error: "Patient not found." }, { status: 404 });
  }

  return NextResponse.json({
    patient: {
      id: String(patient._id),
      name: patient.name,
      age: computeAge(patient.dob),
      dob: patient.dob || "",
      gender: patient.gender || "—",
      phone: patient.phone,
      bloodGroup: patient.bloodGroup || "Not specified",
      allergies: patient.allergies || "None recorded",
      chronicConditions: patient.chronicConditions || "None recorded",
      vitals: [...(patient.vitals || [])].reverse(),
    },
    appointments: appointments.map((a) => {
      const d = a.doctorId as unknown as {
        specialization?: string;
        userId?: { name?: string };
      } | null;
      const h = a.hospitalId as unknown as { name?: string; city?: string } | null;
      return {
        _id: String(a._id),
        date: a.date,
        slot: a.slot,
        consultationType: a.consultationType || "in-person",
        reason: a.reason,
        status: a.status,
        notes: a.notes || "",
        doctorName: d?.userId?.name || "Doctor",
        specialization: d?.specialization || "",
        hospitalName: h?.name || "Hospital",
      };
    }),
    prescriptions: prescriptions.map((p) => {
      const d = p.doctorId as unknown as {
        specialization?: string;
        userId?: { name?: string };
      } | null;
      return {
        _id: String(p._id),
        appointmentId: String(p.appointmentId),
        doctorName: d?.userId?.name || "Doctor",
        specialization: d?.specialization || "",
        diagnosis: p.diagnosis,
        medicines: p.medicines,
        advice: p.advice,
        followUpDate: p.followUpDate || "",
        createdAt: p.createdAt,
      };
    }),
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
  });
}
