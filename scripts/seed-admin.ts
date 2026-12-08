import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { User } from "../models/User";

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
  const adminEmail = process.env.ADMIN_EMAIL?.toLowerCase().trim();
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!mongoUri || !adminEmail || !adminPassword) {
    console.error(
      "Missing MONGODB_URI, ADMIN_EMAIL, or ADMIN_PASSWORD in environment."
    );
    process.exit(1);
  }

  await mongoose.connect(mongoUri);

  const passwordHash = await bcrypt.hash(adminPassword, 10);
  const existing = await User.findOne({ email: adminEmail });

  if (existing) {
    existing.role = "admin";
    existing.passwordHash = passwordHash;
    existing.isVerified = true;
    existing.isActive = true;
    existing.mustChangePassword = false;
    await existing.save();
    console.log(`Updated existing Admin account: ${adminEmail}`);
  } else {
    await User.create({
      name: "Swasthya Kavach System Admin",
      email: adminEmail,
      phone: "+91 800-555-0100",
      passwordHash,
      role: "admin",
      isVerified: true,
      isActive: true,
      mustChangePassword: false,
    });
    console.log(`Created Admin account: ${adminEmail}`);
  }

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("seed-admin error:", err);
  process.exit(1);
});
