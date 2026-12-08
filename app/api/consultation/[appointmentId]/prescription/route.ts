import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { Appointment } from "@/models/Appointment";
import { Doctor } from "@/models/Doctor";
import { Prescription } from "@/models/Prescription";
import { prescriptionSchema } from "@/lib/validators";
import { sanitizeText } from "@/lib/utils";
import { createAndEmitNotification, emitToRoom } from "@/lib/socket";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: { appointmentId: string } }
) {
  const auth = await requireRole(["user", "doctor"]);
  if (auth.errorResponse) return auth.errorResponse;

  await connectDB();
  const apt = await Appointment.findById(params.appointmentId).lean();
  if (!apt) {
    return NextResponse.json({ error: "Appointment not found." }, { status: 404 });
  }

  const doctor = await Doctor.findById(apt.doctorId).lean();
  const callerId = String(auth.user._id);
  const allowed =
    (auth.user.role === "user" && String(apt.userId) === callerId) ||
    (auth.user.role === "doctor" && doctor && String(doctor.userId) === callerId);

  if (!allowed) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const prescription = await Prescription.findOne({
    appointmentId: apt._id,
  }).lean();

  return NextResponse.json({ prescription: prescription || null });
}

export async function POST(
  req: NextRequest,
  { params }: { params: { appointmentId: string } }
) {
  const auth = await requireRole(["doctor"]);
  if (auth.errorResponse) return auth.errorResponse;

  const body = await req.json();
  const parsed = prescriptionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.errors[0]?.message || "Invalid prescription fields." },
      { status: 400 }
    );
  }

  await connectDB();
  const doctor = await Doctor.findOne({ userId: auth.user._id });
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

  const cleanMedicines = parsed.data.medicines.map((m) => ({
    name: sanitizeText(m.name),
    dose: sanitizeText(m.dose),
    frequency: sanitizeText(m.frequency),
    days: m.days,
  }));

  const prescription = await Prescription.findOneAndUpdate(
    { appointmentId: apt._id },
    {
      appointmentId: apt._id,
      doctorId: doctor._id,
      patientId: apt.userId,
      diagnosis: sanitizeText(parsed.data.diagnosis),
      medicines: cleanMedicines,
      advice: sanitizeText(parsed.data.advice || ""),
      followUpDate: parsed.data.followUpDate || "",
    },
    { upsert: true, new: true }
  );

  if (parsed.data.markCompleted !== false && apt.status !== "cancelled" && apt.status !== "rejected") {
    apt.status = "completed";
    apt.notes = sanitizeText(parsed.data.diagnosis);
    await apt.save();
  }

  const eventPayload = {
    appointmentId: String(apt._id),
    status: apt.status,
    prescriptionId: String(prescription._id),
  };
  emitToRoom(`user:${String(apt.userId)}`, "appointment:updated", eventPayload);
  emitToRoom(`doctor:${String(doctor._id)}`, "appointment:updated", eventPayload);

  await createAndEmitNotification({
    userId: String(apt.userId),
    type: "prescription_added",
    title: "Prescription Ready",
    message: `${auth.user.name} added a prescription for your ${apt.date} consultation.`,
    link: "/dashboard/user?tab=history",
  });

  return NextResponse.json(
    {
      message: "Prescription saved and sent to patient.",
      prescription: {
        _id: String(prescription._id),
        diagnosis: prescription.diagnosis,
        medicines: prescription.medicines,
        advice: prescription.advice,
        followUpDate: prescription.followUpDate || "",
        createdAt: prescription.createdAt,
      },
    },
    { status: 201 }
  );
}
