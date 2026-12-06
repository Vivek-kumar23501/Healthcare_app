import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock } from "lucide-react";
import { SERVICE_MODULES } from "@/lib/public-data";
import { ServiceIcon } from "@/components/public/service-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function ServiceModulePage({
  params,
}: {
  params: { slug: string };
}) {
  const mod = SERVICE_MODULES.find((m) => m.slug === params.slug);
  if (!mod) notFound();

  return (
    <div className="bg-gradient-to-b from-sky-50/50 to-white py-16">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <Link
          href="/services"
          className="inline-flex items-center gap-2 text-sm font-medium text-sky-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to all services
        </Link>

        <Card className="mt-6">
          <CardContent className="p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div
                  className={`flex h-14 w-14 items-center justify-center rounded-2xl border ${mod.color}`}
                >
                  <ServiceIcon name={mod.iconName} className="h-7 w-7" />
                </div>
                <div>
                  <h1 className="font-heading text-3xl font-bold text-slate-900">
                    {mod.title}
                  </h1>
                  <p className="text-sm font-medium text-sky-700">{mod.tagline}</p>
                </div>
              </div>
              <Badge variant={mod.status === "Active" ? "teal" : "warning"}>
                {mod.status}
              </Badge>
            </div>

            <p className="text-base leading-relaxed text-slate-600">
              {mod.description}
            </p>

            {mod.status === "Coming Soon" && (
              <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Module Coming Soon in Phase 2</p>
                  <p className="mt-0.5 text-amber-800">
                    This module is currently scheduled for upcoming release. You
                    can already register as a patient, browse verified doctors,
                    and book clinical appointments today.
                  </p>
                </div>
              </div>
            )}

            <div>
              <h2 className="font-heading text-lg font-semibold text-slate-900">
                Planned & Active Capabilities
              </h2>
              <ul className="mt-3 space-y-2.5">
                {mod.highlights.map((h) => (
                  <li key={h} className="flex items-center gap-2.5 text-slate-700">
                    <CheckCircle2 className="h-4 w-4 text-teal-600" aria-hidden="true" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Button asChild>
                <Link href="/doctors">Find Doctors Now</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/signup">Create Patient Account</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
