import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { DoctorsDirectory } from "@/components/public/doctors-directory";

export const metadata: Metadata = {
  title: "Find Doctors",
  description:
    "Search verified Swasthya Kavach doctors by name, medical specialization, and city.",
};

export default function DoctorsPage() {
  return (
    <div className="bg-gradient-to-b from-sky-50/50 to-white py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        <div>
          <Badge variant="default">Verified Clinical Network</Badge>
          <h1 className="mt-3 font-heading text-4xl font-bold text-slate-900">
            Find a Specialist Doctor
          </h1>
          <p className="mt-2 max-w-2xl text-slate-600">
            Browse hospital-credentialed physicians, inspect consultation fees
            and weekly hours, and book appointments from your patient dashboard.
          </p>
        </div>

        <DoctorsDirectory />
      </div>
    </div>
  );
}
