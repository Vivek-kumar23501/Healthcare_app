import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { User } from "@/models/User";
import { Hospital } from "@/models/Hospital";
import { Doctor } from "@/models/Doctor";
import { Appointment } from "@/models/Appointment";
import { Contact } from "@/models/Contact";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireRole(["admin"]);
  if (auth.errorResponse) return auth.errorResponse;

  await connectDB();

  const [hospitals, patients, doctors, appointments, contacts] =
    await Promise.all([
      Hospital.find({})
        .populate("userId", "email isActive createdAt")
        .sort({ createdAt: -1 })
        .lean(),
      User.find({ role: "user" })
        .select("-passwordHash")
        .sort({ createdAt: -1 })
        .lean(),
      Doctor.find({})
        .populate("userId", "name email phone isActive")
        .populate("hospitalId", "name city")
        .sort({ createdAt: -1 })
        .lean(),
      Appointment.find({}).select("status createdAt").lean(),
      Contact.find({}).sort({ createdAt: -1 }).lean(),
    ]);

  const formattedHospitals = hospitals.map((h) => {
    const u = h.userId as unknown as {
      _id?: string;
      email?: string;
      isActive?: boolean;
    } | null;
    return {
      _id: String(h._id),
      userId: String(u?._id || ""),
      name: h.name,
      regNo: h.regNo,
      email: u?.email || "",
      phone: h.phone,
      city: h.city,
      state: h.state,
      pincode: h.pincode,
      address: h.address,
      type: h.type,
      departments: h.departments,
      isActive: u?.isActive ?? true,
    };
  });

  const formattedDoctors = doctors.map((d) => {
    const u = d.userId as unknown as {
      name?: string;
      email?: string;
      phone?: string;
      isActive?: boolean;
    } | null;
    const hosp = d.hospitalId as unknown as { name?: string; city?: string } | null;
    return {
      _id: String(d._id),
      name: u?.name || "Doctor",
      email: u?.email || "",
      phone: u?.phone || "",
      isActive: u?.isActive ?? true,
      specialization: d.specialization,
      qualification: d.qualification,
      experience: d.experience,
      licenseNo: d.licenseNo,
      fee: d.fee,
      hospitalName: hosp?.name || "Hospital",
      hospitalCity: hosp?.city || "",
    };
  });

  const formattedUsers = patients.map((u) => ({
    _id: String(u._id),
    name: u.name,
    email: u.email,
    phone: u.phone,
    gender: u.gender || "—",
    isVerified: u.isVerified,
    isActive: u.isActive,
    createdAt: u.createdAt,
  }));

  const formattedContacts = contacts.map((c) => ({
    _id: String(c._id),
    name: c.name,
    email: c.email,
    subject: c.subject,
    message: c.message,
    status: c.status,
    createdAt: c.createdAt,
  }));

  const statusCounts = [
    {
      name: "Pending",
      value: appointments.filter((a) => a.status === "pending").length,
    },
    {
      name: "Confirmed",
      value: appointments.filter((a) => a.status === "confirmed").length,
    },
    {
      name: "Completed",
      value: appointments.filter((a) => a.status === "completed").length,
    },
    {
      name: "Cancelled",
      value: appointments.filter((a) => a.status === "cancelled").length,
    },
  ];

  const networkDistribution = [
    { category: "Patients", count: formattedUsers.length },
    { category: "Doctors", count: formattedDoctors.length },
    { category: "Hospitals", count: formattedHospitals.length },
    { category: "Appointments", count: appointments.length },
  ];

  return NextResponse.json({
    stats: {
      totalHospitals: formattedHospitals.length,
      totalDoctors: formattedDoctors.length,
      totalUsers: formattedUsers.length,
      totalAppointments: appointments.length,
      unreadContacts: formattedContacts.filter((c) => c.status === "new").length,
    },
    charts: {
      statusCounts,
      networkDistribution,
    },
    hospitals: formattedHospitals,
    users: formattedUsers,
    doctors: formattedDoctors,
    contacts: formattedContacts,
  });
}
