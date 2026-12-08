import Link from "next/link";
import {
  ArrowRight,
  HeartPulse,
  Hospital,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const PORTALS = [
  {
    title: "Patient Portal",
    description: "Book appointments, search verified doctors, and view medical history.",
    href: "/login",
    icon: HeartPulse,
    accent: "bg-sky-100 text-sky-600",
    badge: "Patients",
  },
  {
    title: "Doctor Portal",
    description: "Review upcoming consultations, update schedules, and manage patients.",
    href: "/login/doctor",
    icon: Stethoscope,
    accent: "bg-teal-100 text-teal-600",
    badge: "Doctors",
  },
  {
    title: "Hospital Portal",
    description: "Onboard doctors, manage clinical rosters, and monitor appointments.",
    href: "/login/hospital",
    icon: Hospital,
    accent: "bg-sky-100 text-sky-700",
    badge: "Hospitals",
  },
  {
    title: "Admin Console",
    description: "Register hospitals, manage user accounts, and view platform telemetry.",
    href: "/login/admin",
    icon: ShieldCheck,
    accent: "bg-slate-900 text-white",
    badge: "Admins",
  },
];

export default function LoginSelectorPage() {
  return (
    <div className="w-full max-w-4xl space-y-8 py-4">
      <div className="text-center space-y-2">
        <Badge variant="default">Role-Based Access</Badge>
        <h1 className="font-heading text-3xl font-bold text-slate-900 sm:text-4xl">
          Choose Your Swasthya Kavach Portal
        </h1>
        <p className="text-slate-600">
          Select the login portal matching your Swasthya Kavach account role.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        {PORTALS.map((portal) => {
          const Icon = portal.icon;
          return (
            <Link key={portal.href} href={portal.href} className="group block">
              <Card className="h-full border-slate-200 transition-all group-hover:-translate-y-0.5 group-hover:border-sky-300 group-hover:shadow-soft">
                <CardContent className="flex h-full flex-col justify-between p-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div
                        className={`flex h-12 w-12 items-center justify-center rounded-xl ${portal.accent}`}
                      >
                        <Icon className="h-6 w-6" aria-hidden="true" />
                      </div>
                      <Badge variant="neutral">{portal.badge}</Badge>
                    </div>
                    <div>
                      <h2 className="font-heading text-xl font-semibold text-slate-900 group-hover:text-sky-700">
                        {portal.title}
                      </h2>
                      <p className="mt-1.5 text-sm text-slate-600">
                        {portal.description}
                      </p>
                    </div>
                  </div>
                  <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-sky-600">
                    Continue to {portal.badge} Login
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
