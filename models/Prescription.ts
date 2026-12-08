import mongoose, { Schema, Document, Model } from "mongoose";

export interface IPrescriptionMedicine {
  name: string;
  dose: string;
  frequency: string;
  days: number;
}

export interface IPrescription extends Document {
  _id: mongoose.Types.ObjectId;
  appointmentId: mongoose.Types.ObjectId;
  doctorId: mongoose.Types.ObjectId;
  patientId: mongoose.Types.ObjectId;
  diagnosis: string;
  medicines: IPrescriptionMedicine[];
  advice: string;
  followUpDate?: string;
  createdAt: Date;
  updatedAt: Date;
}

const MedicineSchema = new Schema<IPrescriptionMedicine>(
  {
    name: { type: String, required: true, trim: true, maxlength: 140 },
    dose: { type: String, required: true, trim: true, maxlength: 80 },
    frequency: { type: String, required: true, trim: true, maxlength: 80 },
    days: { type: Number, required: true, min: 1, max: 365 },
  },
  { _id: false }
);

const PrescriptionSchema = new Schema<IPrescription>(
  {
    appointmentId: {
      type: Schema.Types.ObjectId,
      ref: "Appointment",
      required: true,
      unique: true,
      index: true,
    },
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
    diagnosis: { type: String, required: true, trim: true, maxlength: 500 },
    medicines: { type: [MedicineSchema], default: [] },
    advice: { type: String, trim: true, maxlength: 1000, default: "" },
    followUpDate: { type: String, trim: true },
  },
  { timestamps: true }
);

export const Prescription: Model<IPrescription> =
  mongoose.models.Prescription ||
  mongoose.model<IPrescription>("Prescription", PrescriptionSchema);
