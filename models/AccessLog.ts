import mongoose, { Schema, Document, Model } from "mongoose";

export interface IAccessLog extends Document {
  _id: mongoose.Types.ObjectId;
  doctorId: mongoose.Types.ObjectId;
  patientId: mongoose.Types.ObjectId;
  appointmentId: mongoose.Types.ObjectId;
  at: Date;
}

const AccessLogSchema = new Schema<IAccessLog>(
  {
    doctorId: {
      type: Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
      index: true,
    },
    patientId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    appointmentId: {
      type: Schema.Types.ObjectId,
      ref: "Appointment",
      required: true,
    },
    at: { type: Date, default: Date.now, index: true },
  },
  { versionKey: false }
);

export const AccessLog: Model<IAccessLog> =
  mongoose.models.AccessLog ||
  mongoose.model<IAccessLog>("AccessLog", AccessLogSchema);
