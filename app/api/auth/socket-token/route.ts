import { NextResponse } from "next/server";
import { getSessionFromCookies, signAuthToken } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    const user = await User.findById(session.sub)
      .select("email name role mustChangePassword isActive")
      .lean();
    if (!user || !user.isActive || user.role !== session.role) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const token = await signAuthToken({
      sub: String(user._id),
      email: user.email,
      name: user.name,
      role: user.role,
      mustChangePassword: Boolean(user.mustChangePassword),
    });

    return NextResponse.json({ token });
  } catch (err) {
    console.error("GET /api/auth/socket-token error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
