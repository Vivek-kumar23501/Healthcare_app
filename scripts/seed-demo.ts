import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { User } from "../models/User";
import { Hospital } from "../models/Hospital";
import { Doctor } from "../models/Doctor";
import { Appointment } from "../models/Appointment";

function loadEnvFile(filename: string) {
  const filePath = path.resolve(process.cwd(), filename);
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

async function main() {
  loadEnvFile(".env.local");
  loadEnvFile(".env");

  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    console.error("MONGODB_URI is required.");
    process.exit(1);
  }

  await mongoose.connect(mongoUri);

  const demoPassHash = await bcrypt.hash("Demo@1234", 10);

  const hospitalSeeds = [
    {
      email: "apollo.blr@swasthyakavach.health",
      name: "Apollo Care Multispecialty Hospital",
      regNo: "REG-KA-2026-001",
      phone: "+91 80 4123 8900",
      address: "154 Bannerghatta Road",
      city: "Bengaluru",
      state: "Karnataka",
      pincode: "560076",
      type: "Multi-Specialty",
      departments: ["Cardiology", "Neurology", "Pediatrics", "Orthopedics"],
    },
    {
      email: "fortis.bom@swasthyakavach.health",
      name: "Fortis Metro Heart & Trauma Center",
      regNo: "REG-MH-2026-002",
      phone: "+91 22 6754 2200",
      address: "Mulund Goregaon Link Road",
      city: "Mumbai",
      state: "Maharashtra",
      pincode: "400078",
      type: "Emergency Trauma",
      departments: ["Cardiology", "Emergency Medicine", "General Surgery"],
    },
    {
      email: "rainbow.hyd@swasthyakavach.health",
      name: "Rainbow Maternal & Child Care",
      regNo: "REG-TS-2026-003",
      phone: "+91 40 4455 5555",
      address: "Road No 2, Banjara Hills",
      city: "Hyderabad",
      state: "Telangana",
      pincode: "500034",
      type: "Maternity & Child",
      departments: ["Pediatrics", "Obstetrics", "Neonatology"],
    },
  ];

  const createdHospitals: Array<{ id: mongoose.Types.ObjectId; city: string }> = [];

  for (const h of hospitalSeeds) {
    let u = await User.findOne({ email: h.email });
    if (!u) {
      u = await User.create({
        name: h.name,
        email: h.email,
        phone: h.phone,
        passwordHash: demoPassHash,
        role: "hospital",
        isVerified: true,
        isActive: true,
        mustChangePassword: false,
      });
    }

    let hosp = await Hospital.findOne({ regNo: h.regNo });
    if (!hosp) {
      hosp = await Hospital.create({
        userId: u._id,
        name: h.name,
        regNo: h.regNo,
        address: h.address,
        city: h.city,
        state: h.state,
        pincode: h.pincode,
        type: h.type,
        departments: h.departments,
        phone: h.phone,
      });
    }
    createdHospitals.push({ id: hosp._id, city: hosp.city });
  }

  const doctorSeeds = [
    {
      email: "dr.mehta@swasthyakavach.health",
      name: "Dr. Aarav Mehta",
      phone: "+91 98450 11223",
      hospitalIdx: 0,
      specialization: "Cardiology",
      qualification: "MBBS, MD, DM (Cardiology)",
      experience: 14,
      licenseNo: "MCI-KA-44810",
      fee: 900,
      days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    },
    {
      email: "dr.nair@swasthyakavach.health",
      name: "Dr. Priya Nair",
      phone: "+91 98450 33445",
      hospitalIdx: 0,
      specialization: "Neurology",
      qualification: "MBBS, DM (Neurology)",
      experience: 11,
      licenseNo: "MCI-KA-51209",
      fee: 850,
      days: ["Mon", "Wed", "Fri", "Sat"],
    },
    {
      email: "dr.rao@swasthyakavach.health",
      name: "Dr. Vikram Rao",
      phone: "+91 98201 77889",
      hospitalIdx: 1,
      specialization: "Orthopedics",
      qualification: "MBBS, MS (Orthopedics)",
      experience: 9,
      licenseNo: "MCI-MH-62011",
      fee: 700,
      days: ["Tue", "Thu", "Sat"],
    },
    {
      email: "dr.kulkarni@swasthyakavach.health",
      name: "Dr. Rohan Kulkarni",
      phone: "+91 90001 55667",
      hospitalIdx: 2,
      specialization: "Pediatrics",
      qualification: "MBBS, MD (Pediatrics)",
      experience: 8,
      licenseNo: "MCI-TS-71904",
      fee: 600,
      days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    },
  ];

  const createdDoctors: Array<{
    doctorId: mongoose.Types.ObjectId;
    hospitalId: mongoose.Types.ObjectId;
  }> = [];

  for (const d of doctorSeeds) {
    let u = await User.findOne({ email: d.email });
    if (!u) {
      u = await User.create({
        name: d.name,
        email: d.email,
        phone: d.phone,
        passwordHash: demoPassHash,
        role: "doctor",
        isVerified: true,
        isActive: true,
        mustChangePassword: false,
      });
    }

    let doc = await Doctor.findOne({ licenseNo: d.licenseNo });
    if (!doc) {
      doc = await Doctor.create({
        userId: u._id,
        hospitalId: createdHospitals[d.hospitalIdx].id,
        specialization: d.specialization,
        qualification: d.qualification,
        experience: d.experience,
        licenseNo: d.licenseNo,
        fee: d.fee,
        availability: {
          days: d.days,
          startTime: "09:30",
          endTime: "17:30",
        },
      });
    }
    createdDoctors.push({
      doctorId: doc._id,
      hospitalId: doc.hospitalId,
    });
  }

  let patient = await User.findOne({ email: "patient.demo@swasthyakavach.health" });
  if (!patient) {
    patient = await User.create({
      name: "Ananya Sharma",
      email: "patient.demo@swasthyakavach.health",
      phone: "+91 99001 22334",
      passwordHash: demoPassHash,
      role: "user",
      gender: "Female",
      dob: "1996-05-14",
      isVerified: true,
      isActive: true,
      mustChangePassword: false,
    });
  }

  const existingApts = await Appointment.countDocuments({ userId: patient._id });
  if (existingApts === 0 && createdDoctors.length >= 2) {
    await Appointment.insertMany([
      {
        userId: patient._id,
        doctorId: createdDoctors[0].doctorId,
        hospitalId: createdDoctors[0].hospitalId,
        date: "2026-12-12",
        slot: "10:30 AM",
        reason: "Annual cardiac wellness evaluation & ECG checkup.",
        status: "confirmed",
      },
      {
        userId: patient._id,
        doctorId: createdDoctors[1].doctorId,
        hospitalId: createdDoctors[1].hospitalId,
        date: "2026-11-20",
        slot: "02:00 PM",
        reason: "Recurring migraine consultation.",
        status: "completed",
        notes: "Recommended hydration tracking and sleep consistency; follow up in 6 weeks.",
      },
    ]);
  }

  console.log("Demo data seeded successfully!");
  console.log("Demo credentials (Password for all demo accounts: Demo@1234):");
  console.log("- Patient:  patient.demo@swasthyakavach.health (/login)");
  console.log("- Doctor:   dr.mehta@swasthyakavach.health (/login/doctor)");
  console.log("- Hospital: apollo.blr@swasthyakavach.health (/login/hospital)");

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("seed-demo error:", err);
  process.exit(1);
});
