import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { generateTempPassword, requireRole } from "@/lib/auth";
import { Hospital } from "@/models/Hospital";
import { Doctor } from "@/models/Doctor";
import { User } from "@/models/User";
import { sendCredentialsEmail } from "@/lib/mailer";
import { sanitizeText } from "@/lib/utils";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await requireRole(["hospital"]);
  if (auth.errorResponse) return auth.errorResponse;

  await connectDB();
  const hospital = await Hospital.findOne({ userId: auth.user._id });
  if (!hospital) {
    return NextResponse.json({ error: "Hospital not found." }, { status: 404 });
  }

  const doctor = await Doctor.findOne({
    _id: params.id,
    hospitalId: hospital._id,
  });
  if (!doctor) {
    return NextResponse.json({ error: "Doctor not found." }, { status: 404 });
  }

  const doctorUser = await User.findById(doctor.userId);
  if (!doctorUser) {
    return NextResponse.json({ error: "Doctor user not found." }, { status: 404 });
  }

  const body = await req.json();

  if (body.action === "toggle-active") {
    doctorUser.isActive = !doctorUser.isActive;
    await doctorUser.save();
    return NextResponse.json({
      message: `Doctor ${doctorUser.isActive ? "activated" : "deactivated"}.`,
      isActive: doctorUser.isActive,
    });
  }

  if (body.action === "reset-password") {
    const tempPassword = generateTempPassword();
    doctorUser.passwordHash = await bcrypt.hash(tempPassword, 10);
    doctorUser.mustChangePassword = true;
    await doctorUser.save();

    const mailRes = await sendCredentialsEmail({
      email: doctorUser.email,
      name: doctorUser.name,
      role: "doctor",
      tempPassword,
      loginPath: "/login/doctor",
    });

    return NextResponse.json({
      message: "Temporary password reset and emailed to doctor.",
      devTempPassword: mailRes.previewMode ? tempPassword : undefined,
    });
  }

  // Edit doctor profile fields
  if (body.name) doctorUser.name = sanitizeText(String(body.name));
  if (body.phone) doctorUser.phone = sanitizeText(String(body.phone));
  await doctorUser.save();

  if (body.specialization) {
    doctor.specialization = sanitizeText(String(body.specialization));
  }
  if (body.qualification) {
    doctor.qualification = sanitizeText(String(body.qualification));
  }
  if (body.experience !== undefined) {
    doctor.experience = Math.max(0, Number(body.experience));
  }
  if (body.fee !== undefined) {
    doctor.fee = Math.max(0, Number(body.fee));
  }
  if (body.availability) {
    doctor.availability = body.availability;
  }
  await doctor.save();

  return NextResponse.json({ message: "Doctor details updated." });
}
