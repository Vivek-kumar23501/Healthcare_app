import mongoose, { Schema, Document, Model } from "mongoose";

export interface IHospital extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  name: string;
  regNo: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  type: string;
  departments: string[];
  phone: string;
  createdAt: Date;
  updatedAt: Date;
}

const HospitalSchema = new Schema<IHospital>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 160 },
    regNo: { type: String, required: true, unique: true, trim: true },
    address: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true, index: true },
    state: { type: String, required: true, trim: true },
    pincode: { type: String, required: true, trim: true },
    type: { type: String, required: true, trim: true },
    departments: { type: [String], default: [] },
    phone: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

export const Hospital: Model<IHospital> =
  mongoose.models.Hospital ||
  mongoose.model<IHospital>("Hospital", HospitalSchema);
