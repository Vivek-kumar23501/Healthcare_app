import mongoose, { Schema, Document, Model } from "mongoose";

export interface IDoctorAvailability {
  days: string[];
  startTime: string;
  endTime: string;
}

export interface IDoctor extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  hospitalId: mongoose.Types.ObjectId;
  specialization: string;
  qualification: string;
  experience: number;
  licenseNo: string;
  fee: number;
  availability: IDoctorAvailability;
  createdAt: Date;
  updatedAt: Date;
}

const DoctorSchema = new Schema<IDoctor>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    hospitalId: {
      type: Schema.Types.ObjectId,
      ref: "Hospital",
      required: true,
      index: true,
    },
    specialization: { type: String, required: true, trim: true, index: true },
    qualification: { type: String, required: true, trim: true },
    experience: { type: Number, required: true, min: 0 },
    licenseNo: { type: String, required: true, unique: true, trim: true },
    fee: { type: Number, required: true, min: 0 },
    availability: {
      days: {
        type: [String],
        default: ["Mon", "Tue", "Wed", "Thu", "Fri"],
      },
      startTime: { type: String, default: "09:00" },
      endTime: { type: String, default: "17:00" },
    },
  },
  { timestamps: true }
);

export const Doctor: Model<IDoctor> =
  mongoose.models.Doctor || mongoose.model<IDoctor>("Doctor", DoctorSchema);
