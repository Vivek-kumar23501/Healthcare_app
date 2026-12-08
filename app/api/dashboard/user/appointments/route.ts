import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { bookAppointmentSchema } from "@/lib/validators";
import { Doctor } from "@/models/Doctor";
import { Appointment } from "@/models/Appointment";
import { sanitizeText } from "@/lib/utils";
import { createAndEmitNotification, emitToRoom } from "@/lib/socket";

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
  const doctor = await Doctor.findById(parsed.data.doctorId).populate(
    "userId",
    "name isActive"
  );
  const docUser = doctor?.userId as unknown as {
    _id?: string;
    name?: string;
    isActive?: boolean;
  } | null;
  if (!doctor || !docUser?.isActive) {
    return NextResponse.json(
      { error: "Selected doctor is not available." },
      { status: 404 }
    );
  }

  const existing = await Appointment.findOne({
    doctorId: doctor._id,
    date: parsed.data.date,
    slot: parsed.data.slot,
    status: { $in: ["pending", "confirmed"] },
  }).lean();

  if (existing) {
    return NextResponse.json(
      {
        error:
          "This doctor already has an appointment booked for the selected date and slot. Please choose another slot.",
      },
      { status: 409 }
    );
  }

  try {
    const appointment = await Appointment.create({
      userId: auth.user._id,
      doctorId: doctor._id,
      hospitalId: doctor.hospitalId,
      date: parsed.data.date,
      slot: parsed.data.slot,
      consultationType: parsed.data.consultationType,
      reason: sanitizeText(parsed.data.reason),
      status: "pending",
      callStatus: "idle",
    });

    const eventPayload = {
      appointmentId: String(appointment._id),
      patientName: auth.user.name,
      doctorName: docUser.name || "Doctor",
      date: appointment.date,
      slot: appointment.slot,
      consultationType: appointment.consultationType,
      status: appointment.status,
      reason: appointment.reason,
    };

    emitToRoom(`doctor:${String(doctor._id)}`, "appointment:created", eventPayload);
    if (docUser._id) {
      emitToRoom(`user:${String(docUser._id)}`, "appointment:created", eventPayload);
    }
    emitToRoom(
      `hospital:${String(doctor.hospitalId)}`,
      "appointment:created",
      eventPayload
    );

    if (docUser._id) {
      await createAndEmitNotification({
        userId: String(docUser._id),
        type: "appointment_new",
        title: "New Appointment Request",
        message: `${auth.user.name} requested a ${appointment.consultationType} visit on ${appointment.date} at ${appointment.slot}.`,
        link: "/dashboard/doctor?tab=appointments",
      });
    }

    return NextResponse.json(
      {
        message: "Appointment booked and sent to the doctor for confirmation.",
        appointmentId: String(appointment._id),
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    const code = (err as { code?: number })?.code;
    if (code === 11000) {
      return NextResponse.json(
        {
          error:
            "This slot was just booked by another patient. Please pick a different time slot.",
        },
        { status: 409 }
      );
    }
    console.error("POST /api/dashboard/user/appointments error:", err);
    return NextResponse.json(
      { error: "Unable to create appointment." },
      { status: 500 }
    );
  }
}
