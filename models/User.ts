import mongoose, { Schema, Document, Model } from "mongoose";

export type UserRole = "user" | "doctor" | "hospital" | "admin";

export interface IUser extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  role: UserRole;
  gender?: string;
  dob?: string;
  isVerified: boolean;
  isActive: boolean;
  mustChangePassword: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    phone: { type: String, required: true, trim: true, maxlength: 25 },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ["user", "doctor", "hospital", "admin"],
      required: true,
      default: "user",
      index: true,
    },
    gender: { type: String, trim: true },
    dob: { type: String, trim: true },
    isVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    mustChangePassword: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", UserSchema);
