import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { vitalSchema } from "@/lib/validators";
import { User } from "@/models/User";
import { sanitizeText } from "@/lib/utils";

export async function POST(req: NextRequest) {
  const auth = await requireRole(["user"]);
  if (auth.errorResponse) return auth.errorResponse;

  const body = await req.json();
  const parsed = vitalSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.errors[0]?.message || "Invalid vitals input." },
      { status: 400 }
    );
  }

  await connectDB();
  const entry = {
    recordedAt: new Date(),
    bp: parsed.data.bp ? sanitizeText(parsed.data.bp) : "",
    heartRate: parsed.data.heartRate ? sanitizeText(parsed.data.heartRate) : "",
    temp: parsed.data.temp ? sanitizeText(parsed.data.temp) : "",
    weight: parsed.data.weight ? sanitizeText(parsed.data.weight) : "",
    note: sanitizeText(parsed.data.note),
  };

  await User.findByIdAndUpdate(auth.user._id, {
    $push: { vitals: entry },
  });

  return NextResponse.json(
    { message: "Vitals entry added to your medical history.", vital: entry },
    { status: 201 }
  );
}
