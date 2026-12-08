import mongoose, { Schema, Document, Model } from "mongoose";

export type NotificationType =
  | "appointment_new"
  | "appointment_confirmed"
  | "appointment_rejected"
  | "appointment_cancelled"
  | "appointment_completed"
  | "call_incoming"
  | "call_missed"
  | "call_ended"
  | "prescription_added"
  | "system";

export interface INotification extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  type: NotificationType;
  title: string;
  message: string;
  link: string;
  isRead: boolean;
  createdAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: [
        "appointment_new",
        "appointment_confirmed",
        "appointment_rejected",
        "appointment_cancelled",
        "appointment_completed",
        "call_incoming",
        "call_missed",
        "call_ended",
        "prescription_added",
        "system",
      ],
      default: "system",
    },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    message: { type: String, required: true, trim: true, maxlength: 400 },
    link: { type: String, default: "/dashboard", trim: true },
    isRead: { type: Boolean, default: false, index: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

NotificationSchema.index({ userId: 1, createdAt: -1 });

export const Notification: Model<INotification> =
  mongoose.models.Notification ||
  mongoose.model<INotification>("Notification", NotificationSchema);
