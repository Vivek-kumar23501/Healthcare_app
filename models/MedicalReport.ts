import mongoose, { Schema, Document, Model } from "mongoose";

export interface IMedicalReport extends Document {
  _id: mongoose.Types.ObjectId;
  patientId: mongoose.Types.ObjectId;
  title: string;
  category: string;
  fileName: string;
  storedPath: string;
  fileUrl: string;
  mimeType: string;
  fileSize: number;
  uploadedAt: Date;
}

const MedicalReportSchema = new Schema<IMedicalReport>(
  {
    patientId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    category: {
      type: String,
      trim: true,
      default: "Lab Report",
      maxlength: 80,
    },
    fileName: { type: String, required: true, trim: true },
    storedPath: { type: String, required: true },
    fileUrl: { type: String, required: true },
    mimeType: { type: String, required: true },
    fileSize: { type: Number, required: true },
    uploadedAt: { type: Date, default: Date.now, index: true },
  },
  { versionKey: false }
);

export const MedicalReport: Model<IMedicalReport> =
  mongoose.models.MedicalReport ||
  mongoose.model<IMedicalReport>("MedicalReport", MedicalReportSchema);
