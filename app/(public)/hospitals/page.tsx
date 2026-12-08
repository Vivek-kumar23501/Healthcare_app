import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { HospitalsDirectory } from "@/components/public/hospitals-directory";

export const metadata: Metadata = {
  title: "Partner Hospitals",
  description:
    "Explore Swasthya Kavach's accredited partner hospitals, emergency centers, and clinical departments.",
};

export default function HospitalsPage() {
  return (
    <div className="bg-gradient-to-b from-teal-50/40 to-white py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        <div>
          <Badge variant="teal">Accredited Network</Badge>
          <h1 className="mt-3 font-heading text-4xl font-bold text-slate-900">
            Partner Hospitals & Centers
          </h1>
          <p className="mt-2 max-w-2xl text-slate-600">
            Search verified multi-specialty and diagnostic hospitals registered on
            Swasthya Kavach across cities and clinical departments.
          </p>
        </div>

        <HospitalsDirectory />
      </div>
    </div>
  );
}
