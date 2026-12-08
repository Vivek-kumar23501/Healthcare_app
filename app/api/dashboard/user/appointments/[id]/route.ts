import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { Appointment } from "@/models/Appointment";
import { Doctor } from "@/models/Doctor";
import { createAndEmitNotification, emitToRoom } from "@/lib/socket";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await requireRole(["user"]);
  if (auth.errorResponse) return auth.errorResponse;

  const body = await req.json().catch(() => ({}));

  await connectDB();
  const apt = await Appointment.findOne({
    _id: params.id,
    userId: auth.user._id,
  });

  if (!apt) {
    return NextResponse.json(
      { error: "Appointment not found." },
      { status: 404 }
    );
  }

  if (
    apt.status === "completed" ||
    apt.status === "cancelled" ||
    apt.status === "rejected"
  ) {
    return NextResponse.json(
      { error: "This appointment can no longer be updated." },
      { status: 400 }
    );
  }

  const doctor = await Doctor.findById(apt.doctorId).select("userId");

  // Allow patient to change consultationType before call starts
  if (
    body.consultationType &&
    ["in-person", "video", "audio"].includes(body.consultationType) &&
    apt.callStatus === "idle"
  ) {
    apt.consultationType = body.consultationType;
    await apt.save();

    const payload = {
      appointmentId: String(apt._id),
      status: apt.status,
      consultationType: apt.consultationType,
    };
    emitToRoom(`doctor:${String(apt.doctorId)}`, "appointment:updated", payload);
    if (doctor?.userId) {
      emitToRoom(`user:${String(doctor.userId)}`, "appointment:updated", payload);
    }
    emitToRoom(
      `hospital:${String(apt.hospitalId)}`,
      "appointment:updated",
      payload
    );

    return NextResponse.json({
      message: `Consultation mode updated to ${apt.consultationType}.`,
    });
  }

  if (apt.callStatus === "active") {
    return NextResponse.json(
      { error: "Cannot cancel an appointment while call is active." },
      { status: 400 }
    );
  }

  apt.status = "cancelled";
  await apt.save();

  const payload = {
    appointmentId: String(apt._id),
    status: apt.status,
  };
  emitToRoom(`doctor:${String(apt.doctorId)}`, "appointment:updated", payload);
  if (doctor?.userId) {
    emitToRoom(`user:${String(doctor.userId)}`, "appointment:updated", payload);
  }
  emitToRoom(`hospital:${String(apt.hospitalId)}`, "appointment:updated", payload);

  if (doctor?.userId) {
    await createAndEmitNotification({
      userId: String(doctor.userId),
      type: "appointment_cancelled",
      title: "Appointment Cancelled",
      message: `${auth.user.name} cancelled their ${apt.date} (${apt.slot}) appointment.`,
      link: "/dashboard/doctor?tab=appointments",
    });
  }

  return NextResponse.json({ message: "Appointment cancelled." });
}
