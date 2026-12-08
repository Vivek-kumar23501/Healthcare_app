import mongoose, { Schema, Document, Model } from "mongoose";

export type CallSignalType = "join" | "offer" | "answer" | "ice" | "end";

export interface ICallSignal extends Document {
  _id: mongoose.Types.ObjectId;
  appointmentId: mongoose.Types.ObjectId;
  senderId: mongoose.Types.ObjectId;
  senderRole: "user" | "doctor";
  senderTabId: string;
  targetTabId?: string;
  type: CallSignalType;
  payload?: unknown;
  createdAt: Date;
}

const CallSignalSchema = new Schema<ICallSignal>(
  {
    appointmentId: {
      type: Schema.Types.ObjectId,
      ref: "Appointment",
      required: true,
      index: true,
    },
    senderId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    senderRole: {
      type: String,
      enum: ["user", "doctor"],
      required: true,
    },
    senderTabId: { type: String, required: true, trim: true, maxlength: 80 },
    targetTabId: { type: String, trim: true, maxlength: 80 },
    type: {
      type: String,
      enum: ["join", "offer", "answer", "ice", "end"],
      required: true,
    },
    payload: { type: Schema.Types.Mixed },
    createdAt: {
      type: Date,
      default: Date.now,
      expires: 3600,
    },
  },
  { timestamps: false }
);

CallSignalSchema.index({ appointmentId: 1, _id: 1 });

export const CallSignal: Model<ICallSignal> =
  mongoose.models.CallSignal ||
  mongoose.model<ICallSignal>("CallSignal", CallSignalSchema);
