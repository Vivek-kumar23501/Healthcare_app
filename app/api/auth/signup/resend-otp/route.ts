import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Otp } from "@/models/Otp";
import { forgotPasswordSchema } from "@/lib/validators";
import {
  generateNumericOtp,
  hashOtp,
  OTP_EXPIRY_MS,
  OTP_RESEND_COOLDOWN_MS,
} from "@/lib/otp";
import { sendOtpEmail } from "@/lib/mailer";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = forgotPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Valid email is required." },
        { status: 400 }
      );
    }

    const { email } = parsed.data;
    await connectDB();

    const otpDoc = await Otp.findOne({ email, purpose: "signup" });
    if (!otpDoc || !otpDoc.pendingSignup) {
      return NextResponse.json(
        { error: "Signup session expired. Please submit your details again." },
        { status: 400 }
      );
    }

    const elapsed = Date.now() - new Date(otpDoc.lastSentAt).getTime();
    if (elapsed < OTP_RESEND_COOLDOWN_MS) {
      const waitSec = Math.ceil((OTP_RESEND_COOLDOWN_MS - elapsed) / 1000);
      return NextResponse.json(
        { error: `Please wait ${waitSec}s before resending OTP.` },
        { status: 429 }
      );
    }

    const otp = generateNumericOtp();
    otpDoc.otpHash = await hashOtp(otp);
    otpDoc.expiresAt = new Date(Date.now() + OTP_EXPIRY_MS);
    otpDoc.attempts = 0;
    otpDoc.lastSentAt = new Date();
    await otpDoc.save();

    await sendOtpEmail(email, otp, "signup");

    return NextResponse.json({
      message: "A new 6-digit OTP has been sent to your email.",
      expiresInSeconds: 300,
      resendAfterSeconds: 30,
    });
  } catch (error) {
    console.error("POST /api/auth/signup/resend-otp error:", error);
    return NextResponse.json(
      { error: "Failed to resend OTP." },
      { status: 500 }
    );
  }
}
