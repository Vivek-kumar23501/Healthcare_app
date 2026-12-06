import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";

const resetSchema = z
  .object({
    resetToken: z.string().min(10, "Reset session token is missing."),
    newPassword: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(72)
      .regex(/[A-Z]/, "Password must contain at least one uppercase letter.")
      .regex(/[a-z]/, "Password must contain at least one lowercase letter.")
      .regex(/[0-9]/, "Password must contain at least one number."),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = resetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Invalid reset request." },
        { status: 400 }
      );
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error("JWT_SECRET not set.");

    let email = "";
    try {
      const { payload } = await jwtVerify(
        parsed.data.resetToken,
        new TextEncoder().encode(secret)
      );
      if (payload.purpose !== "password-reset" || !payload.email) {
        return NextResponse.json(
          { error: "Invalid reset token." },
          { status: 400 }
        );
      }
      email = String(payload.email);
    } catch {
      return NextResponse.json(
        { error: "Reset session expired. Please request a new OTP." },
        { status: 400 }
      );
    }

    await connectDB();
    const user = await User.findOne({ email, role: "user" });
    if (!user) {
      return NextResponse.json(
        { error: "Account not found." },
        { status: 404 }
      );
    }

    user.passwordHash = await bcrypt.hash(parsed.data.newPassword, 10);
    user.mustChangePassword = false;
    await user.save();

    return NextResponse.json({
      message: "Password reset successfully. You can now log in.",
    });
  } catch (error) {
    console.error("POST /api/auth/reset-password error:", error);
    return NextResponse.json(
      { error: "Failed to reset password." },
      { status: 500 }
    );
  }
}
