import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Contact } from "@/models/Contact";
import { contactSchema } from "@/lib/validators";
import { sendContactNotificationEmail } from "@/lib/mailer";
import { sanitizeText } from "@/lib/utils";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const rl = checkRateLimit(`contact:${ip}`, 5, 10 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many messages sent. Please try again later." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Invalid input." },
        { status: 400 }
      );
    }

    const clean = {
      name: sanitizeText(parsed.data.name),
      email: parsed.data.email,
      subject: sanitizeText(parsed.data.subject),
      message: sanitizeText(parsed.data.message),
    };

    await connectDB();
    const saved = await Contact.create(clean);

    try {
      await sendContactNotificationEmail(clean);
    } catch (mailErr) {
      console.warn("Contact email notification failed:", mailErr);
    }

    return NextResponse.json(
      {
        message:
          "Thank you for contacting Swasthya Kavach. Our team will respond shortly.",
        id: String(saved._id),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/contact error:", error);
    return NextResponse.json(
      { error: "Failed to submit contact form." },
      { status: 500 }
    );
  }
}
