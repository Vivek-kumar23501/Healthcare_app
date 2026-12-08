import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { HealthTipsGrid } from "@/components/public/health-tips-grid";

export const metadata: Metadata = {
  title: "Health Tips & Blog",
  description:
    "Preventive wellness guides, clinical nutrition tips, and medical insights reviewed by Swasthya Kavach physicians.",
};

export default function HealthTipsPage() {
  return (
    <div className="bg-gradient-to-b from-sky-50/40 to-white py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        <div>
          <Badge variant="default">Preventive Wellness</Badge>
          <h1 className="mt-3 font-heading text-4xl font-bold text-slate-900">
            Health Tips & Clinical Insights
          </h1>
          <p className="mt-2 max-w-2xl text-slate-600">
            Evidence-based wellness articles authored by Swasthya Kavach specialists to
            help you and your family stay proactive about everyday health.
          </p>
        </div>

        <HealthTipsGrid />
      </div>
    </div>
  );
}
