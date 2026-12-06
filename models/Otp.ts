import mongoose, { Schema, Document, Model } from "mongoose";

export type OtpPurpose = "signup" | "reset";

export interface IPendingSignup {
  name: string;
  phone: string;
  passwordHash: string;
  gender: string;
  dob: string;
}

export interface IOtp extends Document {
  _id: mongoose.Types.ObjectId;
  email: string;
  otpHash: string;
  purpose: OtpPurpose;
  expiresAt: Date;
  attempts: number;
  lastSentAt: Date;
  pendingSignup?: IPendingSignup;
}

const OtpSchema = new Schema<IOtp>(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    otpHash: { type: String, required: true },
    purpose: {
      type: String,
      enum: ["signup", "reset"],
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expireAfterSeconds: 0 },
    },
    attempts: { type: Number, default: 0 },
    lastSentAt: { type: Date, default: Date.now },
    pendingSignup: {
      name: { type: String },
      phone: { type: String },
      passwordHash: { type: String },
      gender: { type: String },
      dob: { type: String },
    },
  },
  { timestamps: true }
);

OtpSchema.index({ email: 1, purpose: 1 });

export const Otp: Model<IOtp> =
  mongoose.models.Otp || mongoose.model<IOtp>("Otp", OtpSchema);
