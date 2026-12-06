import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { generateTempPassword, requireRole } from "@/lib/auth";
import { registerDoctorSchema } from "@/lib/validators";
import { Hospital } from "@/models/Hospital";
import { User } from "@/models/User";
import { Doctor } from "@/models/Doctor";
import { sendCredentialsEmail } from "@/lib/mailer";
import { sanitizeText } from "@/lib/utils";

export async function POST(req: NextRequest) {
  const auth = await requireRole(["hospital"]);
  if (auth.errorResponse) return auth.errorResponse;

  const body = await req.json();
  const parsed = registerDoctorSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.errors[0]?.message || "Invalid doctor details." },
      { status: 400 }
    );
  }

  await connectDB();
  const hospital = await Hospital.findOne({ userId: auth.user._id });
  if (!hospital) {
    return NextResponse.json({ error: "Hospital not found." }, { status: 404 });
  }

  const {
    name,
    email,
    phone,
    specialization,
    qualification,
    experience,
    licenseNo,
    fee,
    days,
    startTime,
    endTime,
  } = parsed.data;

  const existingEmail = await User.findOne({ email }).lean();
  if (existingEmail) {
    return NextResponse.json(
      { error: "An account with this email already exists." },
      { status: 409 }
    );
  }

  const existingLicense = await Doctor.findOne({ licenseNo }).lean();
  if (existingLicense) {
    return NextResponse.json(
      { error: "A doctor with this license number is already registered." },
      { status: 409 }
    );
  }

  const tempPassword = generateTempPassword();
  const passwordHash = await bcrypt.hash(tempPassword, 10);

  const doctorUser = await User.create({
    name: sanitizeText(name),
    email,
    phone: sanitizeText(phone),
    passwordHash,
    role: "doctor",
    isVerified: true,
    isActive: true,
    mustChangePassword: true,
  });

  try {
    const doctor = await Doctor.create({
      userId: doctorUser._id,
      hospitalId: hospital._id,
      specialization: sanitizeText(specialization),
      qualification: sanitizeText(qualification),
      experience,
      licenseNo: sanitizeText(licenseNo),
      fee,
      availability: { days, startTime, endTime },
    });

    const mailRes = await sendCredentialsEmail({
      email,
      name: sanitizeText(name),
      role: "doctor",
      tempPassword,
      loginPath: "/login/doctor",
    });

    return NextResponse.json(
      {
        message: "Doctor registered and credentials emailed.",
        doctorId: String(doctor._id),
        devTempPassword: mailRes.previewMode ? tempPassword : undefined,
      },
      { status: 201 }
    );
  } catch (err) {
    await User.deleteOne({ _id: doctorUser._id });
    console.error("Doctor creation failed:", err);
    return NextResponse.json(
      { error: "Failed to register doctor." },
      { status: 500 }
    );
  }
}
