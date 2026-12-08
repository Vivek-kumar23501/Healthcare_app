import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SERVICE_MODULES } from "@/lib/public-data";
import { ServiceIcon } from "@/components/public/service-icon";

export const metadata: Metadata = {
  title: "Services",
  description:
    "Explore Swasthya Kavach's 7 intelligent healthcare modules across consultations, diagnostics, emergency, pharmacy, and smart city health.",
};

export default function ServicesPage() {
  return (
    <div className="bg-gradient-to-b from-sky-50/60 to-white py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <Badge variant="default">Healthcare Modules</Badge>
          <h1 className="mt-3 font-heading text-4xl font-bold text-slate-900">
            Swasthya Kavach Services & Capabilities
          </h1>
          <p className="mt-3 text-lg text-slate-600">
            Seven interconnected healthcare pillars engineered to deliver faster,
            safer care for communities and hospital systems.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {SERVICE_MODULES.map((svc) => (
            <Card key={svc.slug} className="flex flex-col justify-between">
              <CardContent className="p-6 space-y-4">
                <div className="flex items-start justify-between">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-xl border ${svc.color}`}
                  >
                    <ServiceIcon name={svc.iconName} className="h-6 w-6" />
                  </div>
                  <Badge variant={svc.status === "Active" ? "teal" : "neutral"}>
                    {svc.status}
                  </Badge>
                </div>

                <div>
                  <h2 className="font-heading text-xl font-semibold text-slate-900">
                    {svc.title}
                  </h2>
                  <p className="mt-1 text-xs font-medium text-sky-700">
                    {svc.tagline}
                  </p>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                    {svc.description}
                  </p>
                </div>

                <ul className="space-y-2 border-t border-slate-100 pt-4 text-sm text-slate-700">
                  {svc.highlights.map((h) => (
                    <li key={h} className="flex items-center gap-2">
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 text-teal-600"
                        aria-hidden="true"
                      />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>

                <div className="pt-2">
                  <Button
                    variant={svc.status === "Active" ? "default" : "outline"}
                    className="w-full"
                    asChild
                  >
                    <Link href={`/services/${svc.slug}`}>
                      {svc.status === "Active" ? "Explore Active Module" : "View Module Preview"}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
