import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { MedicalReport } from "@/models/MedicalReport";
import { sanitizeText } from "@/lib/utils";

const MAX_BYTES = 5 * 1024 * 1024; // 5MB
const ALLOWED_MIME = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
]);

function getUploadDir() {
  return path.resolve(process.cwd(), "uploads");
}

export async function GET() {
  const auth = await requireRole(["user"]);
  if (auth.errorResponse) return auth.errorResponse;

  await connectDB();
  const reports = await MedicalReport.find({ patientId: auth.user._id })
    .sort({ uploadedAt: -1 })
    .lean();

  return NextResponse.json({
    reports: reports.map((r) => ({
      _id: String(r._id),
      title: r.title,
      category: r.category,
      fileName: r.fileName,
      fileUrl: r.fileUrl,
      mimeType: r.mimeType,
      fileSize: r.fileSize,
      uploadedAt: r.uploadedAt,
    })),
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireRole(["user"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const titleRaw = String(formData.get("title") || "").trim();
    const categoryRaw = String(formData.get("category") || "Lab Report").trim();

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please attach a PDF or image file." },
        { status: 400 }
      );
    }

    if (!ALLOWED_MIME.has(file.type)) {
      return NextResponse.json(
        { error: "Only PDF, PNG, JPG, or WEBP files are allowed." },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES || file.size === 0) {
      return NextResponse.json(
        { error: "File size must be between 1 byte and 5 MB." },
        { status: 400 }
      );
    }

    const uploadDir = getUploadDir();
    await fs.mkdir(uploadDir, { recursive: true });

    const ext =
      file.type === "application/pdf"
        ? ".pdf"
        : file.type === "image/png"
          ? ".png"
          : file.type === "image/webp"
            ? ".webp"
            : ".jpg";

    const diskName = `${String(auth.user._id)}-${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
    const storedPath = path.join(uploadDir, diskName);

    const buffer = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(storedPath, buffer);

    await connectDB();
    const doc = await MedicalReport.create({
      patientId: auth.user._id,
      title: sanitizeText(titleRaw || file.name),
      category: sanitizeText(categoryRaw || "Lab Report"),
      fileName: sanitizeText(file.name),
      storedPath,
      fileUrl: "/api/reports/file/pending",
      mimeType: file.type,
      fileSize: file.size,
      uploadedAt: new Date(),
    });

    doc.fileUrl = `/api/reports/file/${String(doc._id)}`;
    await doc.save();

    return NextResponse.json(
      {
        message: "Medical report uploaded.",
        report: {
          _id: String(doc._id),
          title: doc.title,
          category: doc.category,
          fileName: doc.fileName,
          fileUrl: doc.fileUrl,
          mimeType: doc.mimeType,
          fileSize: doc.fileSize,
          uploadedAt: doc.uploadedAt,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/reports error:", err);
    return NextResponse.json(
      { error: "Failed to upload medical report." },
      { status: 500 }
    );
  }
}
