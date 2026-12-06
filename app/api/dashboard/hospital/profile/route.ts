import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { Hospital } from "@/models/Hospital";
import { User } from "@/models/User";
import { sanitizeText } from "@/lib/utils";

const hospitalProfileSchema = z.object({
  name: z.string().trim().min(2).max(160),
  phone: z.string().trim().min(8).max(20),
  address: z.string().trim().min(4).max(300),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  pincode: z.string().trim().min(4).max(12),
  type: z.string().trim().min(2),
  departments: z.array(z.string().trim().min(1)).min(1),
});

export async function PATCH(req: NextRequest) {
  const auth = await requireRole(["hospital"]);
  if (auth.errorResponse) return auth.errorResponse;

  const body = await req.json();
  const parsed = hospitalProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.errors[0]?.message || "Invalid hospital profile." },
      { status: 400 }
    );
  }

  await connectDB();
  const cleanName = sanitizeText(parsed.data.name);
  const cleanPhone = sanitizeText(parsed.data.phone);

  await User.findByIdAndUpdate(auth.user._id, {
    name: cleanName,
    phone: cleanPhone,
  });

  await Hospital.findOneAndUpdate(
    { userId: auth.user._id },
    {
      name: cleanName,
      phone: cleanPhone,
      address: sanitizeText(parsed.data.address),
      city: sanitizeText(parsed.data.city),
      state: sanitizeText(parsed.data.state),
      pincode: sanitizeText(parsed.data.pincode),
      type: sanitizeText(parsed.data.type),
      departments: parsed.data.departments.map(sanitizeText),
    }
  );

  return NextResponse.json({ message: "Hospital profile updated." });
}
