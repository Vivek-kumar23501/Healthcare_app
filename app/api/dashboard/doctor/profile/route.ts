import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { Doctor } from "@/models/Doctor";
import { User } from "@/models/User";
import { sanitizeText } from "@/lib/utils";

const doctorUpdateSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().min(8).max(20).optional(),
  qualification: z.string().trim().min(2).max(120).optional(),
  fee: z.coerce.number().min(0).max(100000).optional(),
  availability: z
    .object({
      days: z.array(z.string()).min(1),
      startTime: z.string().min(4),
      endTime: z.string().min(4),
    })
    .optional(),
});

export async function PATCH(req: NextRequest) {
  const auth = await requireRole(["doctor"]);
  if (auth.errorResponse) return auth.errorResponse;

  const body = await req.json();
  const parsed = doctorUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.errors[0]?.message || "Invalid schedule or profile." },
      { status: 400 }
    );
  }

  await connectDB();
  if (parsed.data.name || parsed.data.phone) {
    await User.findByIdAndUpdate(auth.user._id, {
      ...(parsed.data.name ? { name: sanitizeText(parsed.data.name) } : {}),
      ...(parsed.data.phone ? { phone: sanitizeText(parsed.data.phone) } : {}),
    });
  }

  await Doctor.findOneAndUpdate(
    { userId: auth.user._id },
    {
      ...(parsed.data.qualification
        ? { qualification: sanitizeText(parsed.data.qualification) }
        : {}),
      ...(parsed.data.fee !== undefined ? { fee: parsed.data.fee } : {}),
      ...(parsed.data.availability
        ? { availability: parsed.data.availability }
        : {}),
    }
  );

  return NextResponse.json({ message: "Doctor profile & schedule updated." });
}
