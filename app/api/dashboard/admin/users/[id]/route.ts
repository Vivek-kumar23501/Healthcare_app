import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { User } from "@/models/User";

export async function PATCH(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await requireRole(["admin"]);
  if (auth.errorResponse) return auth.errorResponse;

  await connectDB();
  const user = await User.findOne({ _id: params.id, role: "user" });
  if (!user) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  user.isActive = !user.isActive;
  await user.save();

  return NextResponse.json({
    message: `User ${user.isActive ? "activated" : "deactivated"}.`,
    isActive: user.isActive,
  });
}
