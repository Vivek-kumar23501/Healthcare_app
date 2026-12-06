import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { Doctor } from "@/models/Doctor";
import { Appointment } from "@/models/Appointment";
import { sanitizeText } from "@/lib/utils";

const statusSchema = z.object({
  status: z.enum(["confirmed", "cancelled", "completed"]),
  notes: z.string().max(500).optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await requireRole(["doctor"]);
  if (auth.errorResponse) return auth.errorResponse;

  const body = await req.json();
  const parsed = statusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid appointment status." },
      { status: 400 }
    );
  }

  await connectDB();
  const doctor = await Doctor.findOne({ userId: auth.user._id });
  if (!doctor) {
    return NextResponse.json({ error: "Doctor not found." }, { status: 404 });
  }

  const apt = await Appointment.findOne({
    _id: params.id,
    doctorId: doctor._id,
  });
  if (!apt) {
    return NextResponse.json(
      { error: "Appointment not found." },
      { status: 404 }
    );
  }

  apt.status = parsed.data.status;
  if (parsed.data.notes !== undefined) {
    apt.notes = sanitizeText(parsed.data.notes);
  }
  await apt.save();

  return NextResponse.json({
    message: `Appointment marked as ${parsed.data.status}.`,
  });
}
