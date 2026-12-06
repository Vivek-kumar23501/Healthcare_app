import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { Contact } from "@/models/Contact";

export async function PATCH(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await requireRole(["admin"]);
  if (auth.errorResponse) return auth.errorResponse;

  await connectDB();
  const updated = await Contact.findByIdAndUpdate(
    params.id,
    { status: "read" },
    { new: true }
  );

  if (!updated) {
    return NextResponse.json(
      { error: "Contact message not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({ message: "Marked as read." });
}
