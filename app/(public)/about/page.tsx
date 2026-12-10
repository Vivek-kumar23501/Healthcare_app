import type { Metadata } from "next";
import {
  Ambulance,
  Baby,
  Bot,
  Eye,
  FlaskConical,
  GraduationCap,
  HeartHandshake,
  Layers,
  Pill,
  Stethoscope,
  Video,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Learn about Swasthya Kavach's smart healthcare system, our mission, our project team and roadmap.",
};

const TEAM = [
  {
    name: "Vivek Kumar",
    role: "Project Team Member",
    bio: "Part of the Swasthya Kavach team building a connected, citizen-first healthcare platform.",
  },
  {
    name: "Raj Raushan",
    role: "Project Team Member",
    bio: "Part of the Swasthya Kavach team building a connected, citizen-first healthcare platform.",
  },
  {
    name: "Satyam Kumar",
    role: "Project Team Member",
    bio: "Part of the Swasthya Kavach team building a connected, citizen-first healthcare platform.",
  },
];

const MODULES = [
  {
    icon: Video,
    title: "Smart Digital Healthcare",
    text: "Online appointments, video and audio teleconsultation, digital prescriptions and medical history.",
  },
  {
    icon: FlaskConical,
    title: "Smart Diagnostics",
    text: "Lab test booking, home sample collection and digital reports.",
  },
  {
    icon: Baby,
    title: "Neonatal & Baby Care",
    text: "Growth tracking, vaccination reminders and baby health records.",
  },
  {
    icon: Ambulance,
    title: "Emergency Management",
    text: "One-touch SOS, nearby hospitals and ambulance assistance.",
  },
  {
    icon: Pill,
    title: "Smart Pharmacy",
    text: "Medicine search, nearby stores, price comparison and order tracking.",
  },
  {
    icon: Bot,
    title: "Personal Health Assistant",
    text: "AI chatbot, medication reminders and personalized wellness guidance.",
  },
];

const TIMELINE = [
  {
    phase: "Phase 1 — Q4 2026 (Live)",
    title: "Core Platform, Auth & Role Dashboards",
    description:
      "Public medical directory, OTP-verified patient signup, admin-hospital-doctor onboarding hierarchy, real-time appointment management and video/audio teleconsultation.",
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
      {/* Hero */}
      <section className="bg-gradient-to-b from-sky-50 to-white py-16">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <Badge variant="default">About Swasthya Kavach</Badge>
          <h1 className="mt-4 font-heading text-4xl font-bold text-slate-900 sm:text-5xl">
            Reimagining Connected Healthcare
          </h1>
          <p className="mx-auto mt-4 max-w-3xl text-lg text-slate-600">
            Swasthya Kavach is our smart healthcare system that connects
            patients, doctors, hospitals and city administration on one
            platform—making verified healthcare accessible, transparent, and
            secure.
          </p>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="py-12">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 md:grid-cols-2 lg:px-8">
          <Card className="border-sky-100 bg-sky-50/40">
            <CardContent className="space-y-3 p-8">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-500 text-white">
                <HeartHandshake className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="font-heading text-2xl font-bold text-slate-900">
                Our Mission
              </h2>
              <p className="leading-relaxed text-slate-600">
                To empower every citizen with instant access to verified doctors,
                accredited hospitals, and structured health records while giving
                clinical teams clutter-free digital tools.
              </p>
            </CardContent>
          </Card>

          <Card className="border-teal-100 bg-teal-50/40">
            <CardContent className="space-y-3 p-8">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-600 text-white">
                <Eye className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="font-heading text-2xl font-bold text-slate-900">
                Our Vision
              </h2>
              <p className="leading-relaxed text-slate-600">
                A unified city-scale health network where preventive diagnostics,
                emergency routing, pharmacies, and personalized AI wellness work
                together seamlessly.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Team + Guide */}
      <section className="bg-slate-50/70 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-heading text-3xl font-bold text-slate-900">
              Our Team
            </h2>
            <p className="mt-2 text-slate-600">
              Students united by one goal: patient-first, accessible healthcare.
            </p>
          </div>

          <div className="mt-10 flex flex-wrap justify-center gap-6">
            {TEAM.map((member) => (
              <Card
                key={member.name}
                className="w-full sm:w-[calc(50%-12px)] lg:w-[calc(33.333%-16px)] lg:max-w-sm"
              >
                <CardContent className="flex flex-col items-center p-6 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-teal-600 font-heading text-lg font-bold text-white">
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

          <div className="mx-auto mt-10 max-w-md">
            <Card className="border-teal-100 bg-teal-50/40">
              <CardContent className="flex flex-col items-center p-6 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-teal-600 text-white">
                  <GraduationCap className="h-6 w-6" aria-hidden="true" />
                </div>
                <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-teal-700">
                  Project Guide
                </p>
                <h3 className="mt-1 font-heading text-lg font-semibold text-slate-900">
                  Dr. Rafeeq Ahmad
                </h3>
                <p className="mt-2 text-sm text-slate-600">
                  Guiding the team with valuable direction and mentorship
                  throughout the project.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* System + Roadmap */}
      <section className="py-16">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="space-y-4 lg:col-span-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-100 text-sky-600">
              <Stethoscope className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="font-heading text-3xl font-bold text-slate-900">
              Our Smart Healthcare System
            </h2>
            <p className="text-slate-600">
              One platform that serves individual citizens and the healthcare
              administration, from booking a doctor and consulting online to
              emergency help, medicines and city-level health insights.
            </p>
            <div className="mt-6 grid gap-3">
              {MODULES.map((m) => (
                <div
                  key={m.title}
                  className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4"
                >
                  <m.icon
                    className="mt-0.5 h-5 w-5 shrink-0 text-teal-600"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {m.title}
                    </p>
                    <p className="text-xs text-slate-600">{m.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-5 lg:col-span-7">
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