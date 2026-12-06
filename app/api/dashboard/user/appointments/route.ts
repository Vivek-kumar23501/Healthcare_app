import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { bookAppointmentSchema } from "@/lib/validators";
import { Doctor } from "@/models/Doctor";
import { Appointment } from "@/models/Appointment";
import { sanitizeText } from "@/lib/utils";

export async function POST(req: NextRequest) {
  const auth = await requireRole(["user"]);
  if (auth.errorResponse) return auth.errorResponse;

  const body = await req.json();
  const parsed = bookAppointmentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.errors[0]?.message || "Invalid appointment details." },
      { status: 400 }
    );
  }

  await connectDB();
  const doctor = await Doctor.findById(parsed.data.doctorId).populate("userId", "isActive");
  const docUser = doctor?.userId as unknown as { isActive?: boolean } | null;
  if (!doctor || !docUser?.isActive) {
    return NextResponse.json(
      { error: "Selected doctor is not available." },
      { status: 404 }
    );
  }

  const appointment = await Appointment.create({
    userId: auth.user._id,
    doctorId: doctor._id,
    hospitalId: doctor.hospitalId,
    date: parsed.data.date,
    slot: parsed.data.slot,
    reason: sanitizeText(parsed.data.reason),
    status: "pending",
  });

  return NextResponse.json(
    {
      message: "Appointment booked and sent to the doctor for confirmation.",
      appointmentId: String(appointment._id),
    },
    { status: 201 }
  );
}
