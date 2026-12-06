import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { Otp } from "@/models/Otp";
import { forgotPasswordSchema } from "@/lib/validators";
import {
  generateNumericOtp,
  hashOtp,
  OTP_EXPIRY_MS,
  OTP_RESEND_COOLDOWN_MS,
} from "@/lib/otp";
import { sendOtpEmail } from "@/lib/mailer";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const rl = checkRateLimit(`forgot:${ip}`, 8, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many requests. Wait ${rl.retryAfterSeconds}s.` },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = forgotPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Enter a valid email." },
        { status: 400 }
      );
    }

    const { email } = parsed.data;
    await connectDB();

    const user = await User.findOne({ email, role: "user", isActive: true }).lean();
    if (!user) {
      // Generic response prevents email enumeration
      return NextResponse.json({
        message:
          "If a patient account exists for this email, a 6-digit OTP has been sent.",
        expiresInSeconds: 300,
        resendAfterSeconds: 30,
      });
    }

    const existingOtp = await Otp.findOne({ email, purpose: "reset" });
    if (existingOtp && existingOtp.lastSentAt) {
      const elapsed = Date.now() - new Date(existingOtp.lastSentAt).getTime();
      if (elapsed < OTP_RESEND_COOLDOWN_MS) {
        const waitSec = Math.ceil((OTP_RESEND_COOLDOWN_MS - elapsed) / 1000);
        return NextResponse.json(
          { error: `Please wait ${waitSec}s before requesting another OTP.` },
          { status: 429 }
        );
      }
    }

    const otp = generateNumericOtp();
    const otpHash = await hashOtp(otp);

    await Otp.findOneAndUpdate(
      { email, purpose: "reset" },
      {
        email,
        purpose: "reset",
        otpHash,
        expiresAt: new Date(Date.now() + OTP_EXPIRY_MS),
        attempts: 0,
        lastSentAt: new Date(),
      },
      { upsert: true, new: true }
    );

    await sendOtpEmail(email, otp, "reset");

    return NextResponse.json({
      message:
        "If a patient account exists for this email, a 6-digit OTP has been sent.",
      expiresInSeconds: 300,
      resendAfterSeconds: 30,
    });
  } catch (error) {
    console.error("POST /api/auth/forgot-password error:", error);
    return NextResponse.json(
      { error: "Unable to process password reset request." },
      { status: 500 }
    );
  }
}
