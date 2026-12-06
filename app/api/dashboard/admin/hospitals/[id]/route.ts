import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { generateTempPassword, requireRole } from "@/lib/auth";
import { Hospital } from "@/models/Hospital";
import { Doctor } from "@/models/Doctor";
import { Appointment } from "@/models/Appointment";
import { User } from "@/models/User";
import { sendCredentialsEmail } from "@/lib/mailer";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await requireRole(["admin"]);
  if (auth.errorResponse) return auth.errorResponse;

  await connectDB();
  const hospital = await Hospital.findById(params.id);
  if (!hospital) {
    return NextResponse.json({ error: "Hospital not found." }, { status: 404 });
  }

  const hospUser = await User.findById(hospital.userId);
  if (!hospUser) {
    return NextResponse.json(
      { error: "Hospital user account not found." },
      { status: 404 }
    );
  }

  const body = await req.json();

  if (body.action === "toggle-active") {
    hospUser.isActive = !hospUser.isActive;
    await hospUser.save();
    return NextResponse.json({
      message: `Hospital ${hospUser.isActive ? "activated" : "deactivated"}.`,
      isActive: hospUser.isActive,
    });
  }

  if (body.action === "reset-password") {
    const tempPassword = generateTempPassword();
    hospUser.passwordHash = await bcrypt.hash(tempPassword, 10);
    hospUser.mustChangePassword = true;
    await hospUser.save();

    const mailRes = await sendCredentialsEmail({
      email: hospUser.email,
      name: hospUser.name,
      role: "hospital",
      tempPassword,
      loginPath: "/login/hospital",
    });

    return NextResponse.json({
      message: "Temporary password reset and emailed to hospital.",
      devTempPassword: mailRes.previewMode ? tempPassword : undefined,
    });
  }

  return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await requireRole(["admin"]);
  if (auth.errorResponse) return auth.errorResponse;

  await connectDB();
  const hospital = await Hospital.findById(params.id);
  if (!hospital) {
    return NextResponse.json({ error: "Hospital not found." }, { status: 404 });
  }

  const doctors = await Doctor.find({ hospitalId: hospital._id }).select("userId");
  const doctorUserIds = doctors.map((d) => d.userId);

  await Appointment.deleteMany({ hospitalId: hospital._id });
  await Doctor.deleteMany({ hospitalId: hospital._id });
  if (doctorUserIds.length > 0) {
    await User.deleteMany({ _id: { $in: doctorUserIds } });
  }
  await Hospital.deleteOne({ _id: hospital._id });
  await User.deleteOne({ _id: hospital.userId });

  return NextResponse.json({
    message: "Hospital and linked clinical records deleted.",
  });
}
