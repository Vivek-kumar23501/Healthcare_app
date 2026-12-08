import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { updateProfileSchema } from "@/lib/validators";
import { User } from "@/models/User";
import { sanitizeText } from "@/lib/utils";

export async function PATCH(req: NextRequest) {
  const auth = await requireRole(["user"]);
  if (auth.errorResponse) return auth.errorResponse;

  const body = await req.json();
  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.errors[0]?.message || "Invalid profile details." },
      { status: 400 }
    );
  }

  await connectDB();
  const updated = await User.findByIdAndUpdate(
    auth.user._id,
    {
      name: sanitizeText(parsed.data.name),
      phone: sanitizeText(parsed.data.phone),
      gender: parsed.data.gender,
      dob: parsed.data.dob,
      bloodGroup: parsed.data.bloodGroup
        ? sanitizeText(parsed.data.bloodGroup)
        : "",
      allergies: parsed.data.allergies
        ? sanitizeText(parsed.data.allergies)
        : "",
      chronicConditions: parsed.data.chronicConditions
        ? sanitizeText(parsed.data.chronicConditions)
        : "",
    },
    { new: true }
  ).select("-passwordHash");

  return NextResponse.json({
    message: "Profile updated successfully.",
    profile: updated,
  });
}
