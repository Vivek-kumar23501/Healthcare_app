import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { Doctor } from "@/models/Doctor";
import { Appointment } from "@/models/Appointment";
import { Prescription } from "@/models/Prescription";
import "@/models/Hospital";
import "@/models/User";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireRole(["doctor"]);
  if (auth.errorResponse) return auth.errorResponse;

  await connectDB();
  const doctor = await Doctor.findOne({ userId: auth.user._id })
    .populate("hospitalId", "name city state address phone")
    .lean();

  if (!doctor) {
    return NextResponse.json(
      { error: "Doctor profile not found." },
      { status: 404 }
    );
  }

  const [appointments, prescriptions] = await Promise.all([
    Appointment.find({ doctorId: doctor._id })
      .populate("userId", "name email phone gender dob")
      .sort({ createdAt: -1 })
      .lean(),
    Prescription.find({ doctorId: doctor._id })
      .select("appointmentId")
      .lean(),
  ]);

  const rxSet = new Set(prescriptions.map((p) => String(p.appointmentId)));

  const patientMap = new Map<
    string,
    {
      id: string;
      name: string;
      email: string;
      phone: string;
      gender: string;
      visits: number;
      lastVisit: string;
    }
  >();

  const formattedAppointments = appointments.map((apt) => {
    const patient = apt.userId as unknown as {
      _id?: string;
      name?: string;
      email?: string;
      phone?: string;
      gender?: string;
    } | null;

    const pid = patient?._id ? String(patient._id) : "";

    if (pid) {
      const existing = patientMap.get(pid);
      if (existing) {
        existing.visits += 1;
      } else {
        patientMap.set(pid, {
          id: pid,
          name: patient?.name || "Patient",
          email: patient?.email || "",
          phone: patient?.phone || "",
          gender: patient?.gender || "—",
          visits: 1,
          lastVisit: apt.date,
        });
      }
    }

    return {
      _id: String(apt._id),
      patientId: pid,
      patientName: patient?.name || "Patient",
      patientEmail: patient?.email || "",
      patientPhone: patient?.phone || "",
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
      hasPrescription: rxSet.has(String(apt._id)),
      notes: apt.notes || "",
    };
  });

  const hosp = doctor.hospitalId as unknown as {
    name?: string;
    city?: string;
    state?: string;
    address?: string;
    phone?: string;
  } | null;

  return NextResponse.json({
    mustChangePassword: auth.user.mustChangePassword,
    profile: {
      id: String(doctor._id),
      name: auth.user.name,
      email: auth.user.email,
      phone: auth.user.phone,
      specialization: doctor.specialization,
      qualification: doctor.qualification,
      experience: doctor.experience,
      licenseNo: doctor.licenseNo,
      fee: doctor.fee,
      availability: doctor.availability,
      hospital: hosp,
    },
    stats: {
      totalAppointments: formattedAppointments.length,
      pendingCount: formattedAppointments.filter((a) => a.status === "pending").length,
      confirmedCount: formattedAppointments.filter((a) => a.status === "confirmed").length,
      completedCount: formattedAppointments.filter((a) => a.status === "completed").length,
      patientsCount: patientMap.size,
    },
    appointments: formattedAppointments,
    patients: Array.from(patientMap.values()),
  });
}
