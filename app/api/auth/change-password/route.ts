import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { changePasswordSchema } from "@/lib/validators";
import { requireRole, setAuthCookie, signAuthToken } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const auth = await requireRole(["user", "doctor", "hospital", "admin"]);
    if (auth.errorResponse) return auth.errorResponse;

    const body = await req.json();
    const parsed = changePasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Invalid password input." },
        { status: 400 }
      );
    }

    await connectDB();
    const dbUser = await User.findById(auth.user._id);
    if (!dbUser) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const matchesCurrent = await bcrypt.compare(
      parsed.data.currentPassword,
      dbUser.passwordHash
    );
    if (!matchesCurrent) {
      return NextResponse.json(
        { error: "Current password is incorrect." },
        { status: 400 }
      );
    }

    dbUser.passwordHash = await bcrypt.hash(parsed.data.newPassword, 10);
    dbUser.mustChangePassword = false;
    await dbUser.save();

    const token = await signAuthToken({
      sub: String(dbUser._id),
      email: dbUser.email,
      name: dbUser.name,
      role: dbUser.role,
      mustChangePassword: false,
    });

    const res = NextResponse.json({
      message: "Password updated successfully.",
      token,
    });
    setAuthCookie(res, token);
    return res;
  } catch (error) {
    console.error("POST /api/auth/change-password error:", error);
    return NextResponse.json(
      { error: "Failed to change password." },
      { status: 500 }
    );
  }
}
