import { NextRequest, NextResponse } from "next/server";
import { SignJWT } from "jose";
import { connectDB } from "@/lib/db";
import { Otp } from "@/models/Otp";
import { otpVerifySchema } from "@/lib/validators";
import { OTP_MAX_ATTEMPTS, verifyOtpHash } from "@/lib/otp";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = otpVerifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Invalid OTP input." },
        { status: 400 }
      );
    }

    const { email, otp } = parsed.data;
    await connectDB();

    const otpDoc = await Otp.findOne({ email, purpose: "reset" });
    if (!otpDoc) {
      return NextResponse.json(
        { error: "Invalid or expired OTP. Please request a new code." },
        { status: 400 }
      );
    }

    if (otpDoc.expiresAt.getTime() <= Date.now()) {
      await Otp.deleteOne({ _id: otpDoc._id });
      return NextResponse.json(
        { error: "OTP has expired. Please request a new code." },
        { status: 400 }
      );
    }

    if (otpDoc.attempts >= OTP_MAX_ATTEMPTS) {
      return NextResponse.json(
        {
          error:
            "Maximum verification attempts (5) exceeded. Please request a new OTP.",
        },
        { status: 429 }
      );
    }

    const isMatch = await verifyOtpHash(otp, otpDoc.otpHash);
    if (!isMatch) {
      otpDoc.attempts += 1;
      await otpDoc.save();
      const remaining = Math.max(0, OTP_MAX_ATTEMPTS - otpDoc.attempts);
      return NextResponse.json(
        {
          error:
            remaining > 0
              ? `Incorrect OTP. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`
              : "Maximum verification attempts exceeded. Please request a new OTP.",
        },
        { status: 400 }
      );
    }

    await Otp.deleteOne({ _id: otpDoc._id });

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      throw new Error("JWT_SECRET not configured.");
    }
    const resetToken = await new SignJWT({ email, purpose: "password-reset" })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .setExpirationTime("10m")
      .sign(new TextEncoder().encode(secret));

    return NextResponse.json({
      message: "OTP verified. You can now set a new password.",
      resetToken,
    });
  } catch (error) {
    console.error("POST /api/auth/verify-reset-otp error:", error);
    return NextResponse.json(
      { error: "Failed to verify OTP." },
      { status: 500 }
    );
  }
}
