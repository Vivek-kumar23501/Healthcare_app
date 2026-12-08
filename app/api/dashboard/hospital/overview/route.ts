import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { Hospital } from "@/models/Hospital";
import { Doctor } from "@/models/Doctor";
import { Appointment } from "@/models/Appointment";
import "@/models/User";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireRole(["hospital"]);
  if (auth.errorResponse) return auth.errorResponse;

  await connectDB();
  const hospital = await Hospital.findOne({ userId: auth.user._id }).lean();
  if (!hospital) {
    return NextResponse.json(
      { error: "Hospital profile not found." },
      { status: 404 }
    );
  }

  const doctors = await Doctor.find({ hospitalId: hospital._id })
    .populate("userId", "name email phone isActive mustChangePassword")
    .sort({ createdAt: -1 })
    .lean();

  const appointments = await Appointment.find({ hospitalId: hospital._id })
    .populate("userId", "name email")
    .populate({
      path: "doctorId",
      populate: { path: "userId", select: "name" },
    })
    .sort({ createdAt: -1 })
    .lean();

  const formattedDoctors = doctors.map((d) => {
    const u = d.userId as unknown as {
      _id?: string;
      name?: string;
      email?: string;
      phone?: string;
      isActive?: boolean;
    } | null;
    return {
      _id: String(d._id),
      userId: String(u?._id || ""),
      name: u?.name || "Doctor",
      email: u?.email || "",
      phone: u?.phone || "",
      isActive: u?.isActive ?? true,
      specialization: d.specialization,
      qualification: d.qualification,
      experience: d.experience,
      licenseNo: d.licenseNo,
      fee: d.fee,
      availability: d.availability,
    };
  });

  const formattedAppointments = appointments.map((apt) => {
    const p = apt.userId as unknown as { name?: string; email?: string } | null;
    const doc = apt.doctorId as unknown as {
      specialization?: string;
      userId?: { name?: string };
    } | null;
    return {
      _id: String(apt._id),
      patientName: p?.name || "Patient",
      doctorName: doc?.userId?.name || "Doctor",
      specialization: doc?.specialization || "",
      date: apt.date,
      slot: apt.slot,
      consultationType: apt.consultationType || "in-person",
      callStatus: apt.callStatus || "idle",
      status: apt.status,
      reason: apt.reason,
    };
  });

  return NextResponse.json({
    mustChangePassword: auth.user.mustChangePassword,
    hospital: {
      _id: String(hospital._id),
      name: hospital.name,
      regNo: hospital.regNo,
      email: auth.user.email,
      phone: hospital.phone,
      address: hospital.address,
      city: hospital.city,
      state: hospital.state,
      pincode: hospital.pincode,
      type: hospital.type,
      departments: hospital.departments,
    },
    stats: {
      totalDoctors: formattedDoctors.length,
      activeDoctors: formattedDoctors.filter((d) => d.isActive).length,
      totalAppointments: formattedAppointments.length,
      pendingAppointments: formattedAppointments.filter(
        (a) => a.status === "pending"
      ).length,
    },
    doctors: formattedDoctors,
    appointments: formattedAppointments,
  });
}
