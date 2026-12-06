import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { generateTempPassword, requireRole } from "@/lib/auth";
import { registerHospitalSchema } from "@/lib/validators";
import { User } from "@/models/User";
import { Hospital } from "@/models/Hospital";
import { sendCredentialsEmail } from "@/lib/mailer";
import { sanitizeText } from "@/lib/utils";

export async function POST(req: NextRequest) {
  const auth = await requireRole(["admin"]);
  if (auth.errorResponse) return auth.errorResponse;

  const body = await req.json();
  const parsed = registerHospitalSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.errors[0]?.message || "Invalid hospital details." },
      { status: 400 }
    );
  }

  const {
    name,
    regNo,
    email,
    phone,
    address,
    city,
    state,
    pincode,
    type,
    departments,
  } = parsed.data;

  await connectDB();
  const existingEmail = await User.findOne({ email }).lean();
  if (existingEmail) {
    return NextResponse.json(
      { error: "An account with this email already exists." },
      { status: 409 }
    );
  }

  const existingRegNo = await Hospital.findOne({ regNo }).lean();
  if (existingRegNo) {
    return NextResponse.json(
      { error: "A hospital with this registration number already exists." },
      { status: 409 }
    );
  }

  const tempPassword = generateTempPassword();
  const passwordHash = await bcrypt.hash(tempPassword, 10);

  const hospitalUser = await User.create({
    name: sanitizeText(name),
    email,
    phone: sanitizeText(phone),
    passwordHash,
    role: "hospital",
    isVerified: true,
    isActive: true,
    mustChangePassword: true,
  });

  try {
    const hospital = await Hospital.create({
      userId: hospitalUser._id,
      name: sanitizeText(name),
      regNo: sanitizeText(regNo),
      address: sanitizeText(address),
      city: sanitizeText(city),
      state: sanitizeText(state),
      pincode: sanitizeText(pincode),
      type: sanitizeText(type),
      departments: departments.map(sanitizeText),
      phone: sanitizeText(phone),
    });

    const mailRes = await sendCredentialsEmail({
      email,
      name: sanitizeText(name),
      role: "hospital",
      tempPassword,
      loginPath: "/login/hospital",
    });

    return NextResponse.json(
      {
        message: "Hospital registered and temporary credentials emailed.",
        hospitalId: String(hospital._id),
        devTempPassword: mailRes.previewMode ? tempPassword : undefined,
      },
      { status: 201 }
    );
  } catch (err) {
    await User.deleteOne({ _id: hospitalUser._id });
    console.error("Hospital creation failed:", err);
    return NextResponse.json(
      { error: "Failed to register hospital." },
      { status: 500 }
    );
  }
}
