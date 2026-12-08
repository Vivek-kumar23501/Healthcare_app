import type { Metadata } from "next";
import { Award, Cpu, Eye, HeartHandshake, Layers, Shield } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Learn about Swasthya Kavach's mission, clinical leadership, modern technology stack, and roadmap.",
};

const TEAM = [
  {
    name: "Dr. Meera Deshmukh",
    role: "Chief Medical Officer",
    bio: "18+ years in internal medicine and hospital digital transformation across multispecialty networks.",
  },
  {
    name: "Arjun Krishnan",
    role: "VP of Platform Engineering",
    bio: "Architects secure health-tech infrastructure, zero-trust APIs, and low-latency patient workflows.",
  },
  {
    name: "Dr. Farhan Siddiqui",
    role: "Director of Clinical Quality",
    bio: "Leads hospital accreditation verification and physician onboarding standards across partner cities.",
  },
  {
    name: "Neha Kulkarni",
    role: "Head of Patient Experience",
    bio: "Designs inclusive, accessible interfaces that empower patients of all ages to navigate care effortlessly.",
  },
];

const TECH_STACK = [
  "Next.js 14 App Router",
  "TypeScript",
  "Tailwind CSS & shadcn/ui",
  "MongoDB & Mongoose",
  "JWT httpOnly Cookies",
  "Zod Input Validation",
  "Nodemailer SMTP & OTP",
  "Recharts Telemetry",
];

const TIMELINE = [
  {
    phase: "Phase 1 — Q4 2026 (Live)",
    title: "Core Platform, Auth & Role Dashboards",
    description:
      "Public medical directory, OTP-verified patient signup, admin-hospital-doctor onboarding hierarchy, and appointment management.",
  },
  {
    phase: "Phase 2 — Q1 2027",
    title: "Diagnostics, Pharmacy & Baby Care",
    description:
      "Integrated lab test booking, digital prescription fulfillment, and pediatric vaccination trackers.",
  },
  {
    phase: "Phase 3 — Q2 2027",
    title: "AI Triage & Emergency SOS Grid",
    description:
      "Intelligent symptom assistant, real-time ambulance routing, and smart city hospital capacity telemetry.",
  },
];

export default function AboutPage() {
  return (
    <div>
      <section className="bg-gradient-to-b from-sky-50 to-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <Badge variant="default">About Swasthya Kavach</Badge>
          <h1 className="mt-4 font-heading text-4xl font-bold text-slate-900 sm:text-5xl">
            Reimagining Connected Healthcare
          </h1>
          <p className="mx-auto mt-4 max-w-3xl text-lg text-slate-600">
            Swasthya Kavach bridges the gap between fragmented hospital systems and
            modern patient expectations—making verified healthcare accessible,
            transparent, and secure.
          </p>
        </div>
      </section>

      <section className="py-12">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 md:grid-cols-2 lg:px-8">
          <Card className="border-sky-100 bg-sky-50/40">
            <CardContent className="p-8 space-y-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-500 text-white">
                <HeartHandshake className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="font-heading text-2xl font-bold text-slate-900">
                Our Mission
              </h2>
              <p className="text-slate-600 leading-relaxed">
                To empower every citizen with instant access to verified doctors,
                accredited hospitals, and structured health records while giving
                clinical teams clutter-free digital tools.
              </p>
            </CardContent>
          </Card>

          <Card className="border-teal-100 bg-teal-50/40">
            <CardContent className="p-8 space-y-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-600 text-white">
                <Eye className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="font-heading text-2xl font-bold text-slate-900">
                Our Vision
              </h2>
              <p className="text-slate-600 leading-relaxed">
                A unified city-scale health network where preventive diagnostics,
                emergency routing, pharmacies, and personalized AI wellness work
                together seamlessly.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      <section className="bg-slate-50/70 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="font-heading text-3xl font-bold text-slate-900">
              Leadership Team
            </h2>
            <p className="mt-2 text-slate-600">
              Clinicians and engineers united by patient-first design.
            </p>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {TEAM.map((member) => (
              <Card key={member.name}>
                <CardContent className="p-6">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-teal-600 font-heading text-base font-bold text-white">
                    {member.name
                      .split(" ")
                      .slice(0, 2)
                      .map((n) => n[0])
                      .join("")}
                  </div>
                  <h3 className="mt-4 font-heading text-base font-semibold text-slate-900">
                    {member.name}
                  </h3>
                  <p className="text-xs font-semibold text-sky-700">
                    {member.role}
                  </p>
                  <p className="mt-2 text-sm text-slate-600">{member.bio}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-100 text-sky-600">
              <Cpu className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="font-heading text-3xl font-bold text-slate-900">
              Technology Architecture
            </h2>
            <p className="text-slate-600">
              Engineered with modern web standards, strict TypeScript validation,
              and defense-in-depth authentication.
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              {TECH_STACK.map((tech) => (
                <Badge key={tech} variant="default" className="px-3 py-1">
                  {tech}
                </Badge>
              ))}
            </div>
            <div className="mt-6 grid grid-cols-2 gap-4 pt-2">
              <div className="rounded-xl border border-slate-200 p-4">
                <Shield className="h-5 w-5 text-teal-600" aria-hidden="true" />
                <p className="mt-2 text-sm font-semibold text-slate-900">
                  Zero-Trust Guards
                </p>
                <p className="text-xs text-slate-600">
                  Middleware + API role enforcement
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 p-4">
                <Award className="h-5 w-5 text-sky-600" aria-hidden="true" />
                <p className="mt-2 text-sm font-semibold text-slate-900">
                  Accessible UI
                </p>
                <p className="text-xs text-slate-600">
                  Semantic HTML & WCAG focus flows
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-5">
            <div className="flex items-center gap-2.5">
              <Layers className="h-5 w-5 text-teal-600" aria-hidden="true" />
              <h2 className="font-heading text-2xl font-bold text-slate-900">
                Platform Roadmap Timeline
              </h2>
            </div>
            <div className="space-y-4">
              {TIMELINE.map((item) => (
                <Card key={item.phase} className="border-l-4 border-l-sky-500">
                  <CardContent className="p-5">
                    <span className="text-xs font-semibold uppercase tracking-wider text-teal-700">
                      {item.phase}
                    </span>
                    <h3 className="mt-1 font-heading text-lg font-semibold text-slate-900">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-sm text-slate-600">
                      {item.description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
