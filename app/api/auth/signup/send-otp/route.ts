import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { Otp } from "@/models/Otp";
import { signupInitSchema } from "@/lib/validators";
import {
  generateNumericOtp,
  hashOtp,
  OTP_EXPIRY_MS,
  OTP_RESEND_COOLDOWN_MS,
} from "@/lib/otp";
import { sendOtpEmail } from "@/lib/mailer";
import { checkRateLimit } from "@/lib/rate-limit";
import { sanitizeText } from "@/lib/utils";

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const rl = checkRateLimit(`signup-otp:${ip}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many requests. Try again in ${rl.retryAfterSeconds}s.` },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = signupInitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Invalid signup details." },
        { status: 400 }
      );
    }

    const { name, email, phone, password, gender, dob } = parsed.data;
    await connectDB();

    const existingUser = await User.findOne({ email }).lean();
    if (existingUser) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const existingOtp = await Otp.findOne({ email, purpose: "signup" });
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

    const passwordHash = await bcrypt.hash(password, 10);
    const otp = generateNumericOtp();
    const otpHash = await hashOtp(otp);
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MS);

    await Otp.findOneAndUpdate(
      { email, purpose: "signup" },
      {
        email,
        purpose: "signup",
        otpHash,
        expiresAt,
        attempts: 0,
        lastSentAt: new Date(),
        pendingSignup: {
          name: sanitizeText(name),
          phone: sanitizeText(phone),
          passwordHash,
          gender,
          dob,
        },
      },
      { upsert: true, new: true }
    );

    const mailRes = await sendOtpEmail(email, otp, "signup");

    return NextResponse.json({
      message: "6-digit verification code sent to your email.",
      expiresInSeconds: 300,
      resendAfterSeconds: 30,
      devPreview: mailRes.previewMode ? true : undefined,
    });
  } catch (error) {
    console.error("POST /api/auth/signup/send-otp error:", error);
    return NextResponse.json(
      { error: "Failed to send verification OTP." },
      { status: 500 }
    );
  }
}
