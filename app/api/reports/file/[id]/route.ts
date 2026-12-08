import fs from "fs/promises";
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { MedicalReport } from "@/models/MedicalReport";
import { Doctor } from "@/models/Doctor";
import { Appointment } from "@/models/Appointment";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await requireRole(["user", "doctor"]);
  if (auth.errorResponse) return auth.errorResponse;

  await connectDB();
  const report = await MedicalReport.findById(params.id).lean();
  if (!report) {
    return NextResponse.json({ error: "Report not found." }, { status: 404 });
  }

  let allowed = false;
  if (
    auth.user.role === "user" &&
    String(report.patientId) === String(auth.user._id)
  ) {
    allowed = true;
  } else if (auth.user.role === "doctor") {
    const doctor = await Doctor.findOne({ userId: auth.user._id }).lean();
    if (doctor) {
      const apt = await Appointment.findOne({
        doctorId: doctor._id,
        userId: report.patientId,
        status: { $in: ["pending", "confirmed", "completed"] },
      }).lean();
      if (apt) allowed = true;
    }
  }

  if (!allowed) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  try {
    const fileBuf = await fs.readFile(report.storedPath);
    return new NextResponse(fileBuf, {
      status: 200,
      headers: {
        "Content-Type": report.mimeType,
        "Content-Disposition": `inline; filename="${encodeURIComponent(report.fileName)}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "File missing on disk." },
      { status: 404 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await requireRole(["user"]);
  if (auth.errorResponse) return auth.errorResponse;

  await connectDB();
  const report = await MedicalReport.findOne({
    _id: params.id,
    patientId: auth.user._id,
  });
  if (!report) {
    return NextResponse.json({ error: "Report not found." }, { status: 404 });
  }

  await fs.unlink(report.storedPath).catch(() => {});
  await MedicalReport.deleteOne({ _id: report._id });

  return NextResponse.json({ message: "Report deleted." });
}
