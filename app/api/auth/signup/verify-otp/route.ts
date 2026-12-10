import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { Otp } from "@/models/Otp";
import { otpVerifySchema } from "@/lib/validators";
import { OTP_MAX_ATTEMPTS, verifyOtpHash } from "@/lib/otp";
import { setAuthCookie, signAuthToken } from "@/lib/auth";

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

    const otpDoc = await Otp.findOne({ email, purpose: "signup" });
    if (!otpDoc || !otpDoc.pendingSignup) {
      return NextResponse.json(
        { error: "OTP expired or not found. Please sign up again." },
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
            "Maximum verification attempts (5) exceeded. Please resend a new OTP.",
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

    const existing = await User.findOne({ email }).lean();
    if (existing) {
      await Otp.deleteOne({ _id: otpDoc._id });
      return NextResponse.json(
        { error: "Account already exists. Please log in." },
        { status: 409 }
      );
    }

    const user = await User.create({
      name: otpDoc.pendingSignup.name,
      email,
      phone: otpDoc.pendingSignup.phone,
      passwordHash: otpDoc.pendingSignup.passwordHash,
      gender: otpDoc.pendingSignup.gender,
      dob: otpDoc.pendingSignup.dob,
      role: "user",
      isVerified: true,
      isActive: true,
      mustChangePassword: false,
    });

    await Otp.deleteOne({ _id: otpDoc._id });

    const token = await signAuthToken({
      sub: String(user._id),
      email: user.email,
      name: user.name,
      role: user.role,
      mustChangePassword: false,
    });

    const res = NextResponse.json(
      {
        message: "Account verified and created successfully.",
        redirectTo: "/dashboard/user",
        token,
        user: {
          id: String(user._id),
          name: user.name,
          email: user.email,
          role: user.role,
        },
      },
      { status: 201 }
    );
    setAuthCookie(res, token);
    return res;
  } catch (error) {
    console.error("POST /api/auth/signup/verify-otp error:", error);
    return NextResponse.json(
      { error: "Failed to verify OTP." },
      { status: 500 }
    );
  }
}
