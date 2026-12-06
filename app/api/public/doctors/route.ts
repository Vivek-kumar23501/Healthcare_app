import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Doctor } from "@/models/Doctor";
import "@/models/User";
import "@/models/Hospital";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const q = (searchParams.get("q") || "").trim().toLowerCase();
    const specialization = (searchParams.get("specialization") || "")
      .trim()
      .toLowerCase();
    const city = (searchParams.get("city") || "").trim().toLowerCase();

    const doctors = await Doctor.find({})
      .populate("userId", "name email phone isActive")
      .populate("hospitalId", "name city state address type userId")
      .lean();

    const formatted = doctors
      .filter((doc) => {
        const user = doc.userId as unknown as {
          name?: string;
          isActive?: boolean;
        } | null;
        const hosp = doc.hospitalId as unknown as {
          name?: string;
          city?: string;
        } | null;
        if (!user || user.isActive === false || !hosp) return false;

        if (
          specialization &&
          specialization !== "all" &&
          doc.specialization.toLowerCase() !== specialization
        ) {
          return false;
        }
        if (
          city &&
          city !== "all" &&
          (hosp.city || "").toLowerCase() !== city
        ) {
          return false;
        }
        if (q) {
          const hay = `${user.name ?? ""} ${doc.specialization} ${doc.qualification} ${hosp.name ?? ""} ${hosp.city ?? ""}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .map((doc) => {
        const user = doc.userId as unknown as {
          _id: string;
          name: string;
          phone: string;
        };
        const hosp = doc.hospitalId as unknown as {
          _id: string;
          name: string;
          city: string;
          state: string;
          address: string;
        };
        return {
          _id: String(doc._id),
          name: user.name,
          specialization: doc.specialization,
          qualification: doc.qualification,
          experience: doc.experience,
          fee: doc.fee,
          availability: doc.availability,
          hospital: {
            _id: String(hosp._id),
            name: hosp.name,
            city: hosp.city,
            state: hosp.state,
            address: hosp.address,
          },
        };
      });

    return NextResponse.json({ doctors: formatted });
  } catch (error) {
    console.error("GET /api/public/doctors error:", error);
    return NextResponse.json(
      { error: "Unable to load doctors." },
      { status: 500 }
    );
  }
}
