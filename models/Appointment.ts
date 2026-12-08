import mongoose, { Schema, Document, Model } from "mongoose";

export type AppointmentStatus =
  | "pending"
  | "confirmed"
  | "rejected"
  | "cancelled"
  | "completed";

export type ConsultationType = "in-person" | "video" | "audio";

export type CallStatus =
  | "idle"
  | "ringing"
  | "active"
  | "completed"
  | "missed"
  | "declined";

export interface IAppointment extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  doctorId: mongoose.Types.ObjectId;
  hospitalId: mongoose.Types.ObjectId;
  date: string;
  slot: string;
  reason: string;
  status: AppointmentStatus;
  consultationType: ConsultationType;
  meetingLink?: string;
  rejectReason?: string;
  notes?: string;
  callStatus: CallStatus;
  callStartedAt?: Date;
  callEndedAt?: Date;
  callDuration?: number;
  createdAt: Date;
  updatedAt: Date;
}

const AppointmentSchema = new Schema<IAppointment>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    doctorId: {
      type: Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
      index: true,
    },
    hospitalId: {
      type: Schema.Types.ObjectId,
      ref: "Hospital",
      required: true,
      index: true,
    },
    date: { type: String, required: true, trim: true },
    slot: { type: String, required: true, trim: true },
    reason: { type: String, required: true, trim: true, maxlength: 500 },
    status: {
      type: String,
      enum: ["pending", "confirmed", "rejected", "cancelled", "completed"],
      default: "pending",
      index: true,
    },
    consultationType: {
      type: String,
      enum: ["in-person", "video", "audio"],
      default: "in-person",
    },
    meetingLink: { type: String, trim: true, maxlength: 500 },
    rejectReason: { type: String, trim: true, maxlength: 400 },
    notes: { type: String, trim: true, maxlength: 500 },
    callStatus: {
      type: String,
      enum: ["idle", "ringing", "active", "completed", "missed", "declined"],
      default: "idle",
    },
    callStartedAt: { type: Date },
    callEndedAt: { type: Date },
    callDuration: { type: Number, min: 0 },
  },
  { timestamps: true }
);

AppointmentSchema.index(
  { doctorId: 1, date: 1, slot: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ["pending", "confirmed"] } },
  }
);

export const Appointment: Model<IAppointment> =
  mongoose.models.Appointment ||
  mongoose.model<IAppointment>("Appointment", AppointmentSchema);
