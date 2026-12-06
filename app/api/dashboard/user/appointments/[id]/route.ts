import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { Appointment } from "@/models/Appointment";

export async function PATCH(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await requireRole(["user"]);
  if (auth.errorResponse) return auth.errorResponse;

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

  if (apt.status === "completed" || apt.status === "cancelled") {
    return NextResponse.json(
      { error: "This appointment can no longer be cancelled." },
      { status: 400 }
    );
  }

  apt.status = "cancelled";
  await apt.save();

  return NextResponse.json({ message: "Appointment cancelled." });
}
