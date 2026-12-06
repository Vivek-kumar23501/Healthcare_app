import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Hospital } from "@/models/Hospital";
import "@/models/User";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const q = (searchParams.get("q") || "").trim().toLowerCase();
    const city = (searchParams.get("city") || "").trim().toLowerCase();
    const type = (searchParams.get("type") || "").trim().toLowerCase();

    const hospitals = await Hospital.find({})
      .populate("userId", "isActive email")
      .lean();

    const formatted = hospitals
      .filter((h) => {
        const user = h.userId as unknown as { isActive?: boolean } | null;
        if (!user || user.isActive === false) return false;

        if (city && city !== "all" && h.city.toLowerCase() !== city) {
          return false;
        }
        if (type && type !== "all" && h.type.toLowerCase() !== type) {
          return false;
        }
        if (q) {
          const hay = `${h.name} ${h.city} ${h.state} ${h.type} ${h.departments.join(" ")}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .map((h) => ({
        _id: String(h._id),
        name: h.name,
        regNo: h.regNo,
        address: h.address,
        city: h.city,
        state: h.state,
        pincode: h.pincode,
        type: h.type,
        departments: h.departments,
        phone: h.phone,
      }));

    return NextResponse.json({ hospitals: formatted });
  } catch (error) {
    console.error("GET /api/public/hospitals error:", error);
    return NextResponse.json(
      { error: "Unable to load hospitals." },
      { status: 500 }
    );
  }
}
