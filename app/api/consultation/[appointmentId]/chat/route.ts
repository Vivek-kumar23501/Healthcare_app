import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { Appointment } from "@/models/Appointment";
import { Doctor } from "@/models/Doctor";
import { ChatMessage } from "@/models/ChatMessage";
import { sanitizeText } from "@/lib/utils";

const chatSchema = z.object({
  text: z.string().trim().min(1).max(1000),
});

export async function POST(
  req: NextRequest,
  { params }: { params: { appointmentId: string } }
) {
  const auth = await requireRole(["user", "doctor"]);
  if (auth.errorResponse) return auth.errorResponse;

  const { appointmentId } = params;
  if (!/^[0-9a-fA-F]{24}$/.test(appointmentId)) {
    return NextResponse.json({ error: "Invalid appointment ID." }, { status: 400 });
  }

  const body = await req.json();
  const parsed = chatSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Message text is required." }, { status: 400 });
  }

  await connectDB();
  const apt = await Appointment.findById(appointmentId).lean();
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

  const saved = await ChatMessage.create({
    appointmentId: apt._id,
    senderId: auth.user._id,
    senderRole: auth.user.role,
    senderName: auth.user.name,
    text: sanitizeText(parsed.data.text),
  });

  return NextResponse.json(
    {
      message: {
        _id: String(saved._id),
        senderId: String(saved.senderId),
        senderRole: saved.senderRole,
        senderName: saved.senderName,
        text: saved.text,
        createdAt: saved.createdAt,
      },
    },
    { status: 201 }
  );
}
