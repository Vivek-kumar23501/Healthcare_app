import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Clock,
  HeartPulse,
  Hospital,
  Lock,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  UserCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { FadeIn } from "@/components/shared/motion-wrapper";
import { ServiceIcon } from "@/components/public/service-icon";
import { FAQS, SERVICE_MODULES, TESTIMONIALS } from "@/lib/public-data";

const STATS = [
  { label: "Partner Hospitals", value: "120+" },
  { label: "Verified Doctors", value: "850+" },
  { label: "Patients Served", value: "50K+" },
  { label: "Avg. Booking Time", value: "< 90s" },
];

const STEPS = [
  {
    step: "01",
    title: "Verify & Create Profile",
    description:
      "Patients sign up in seconds with secure 6-digit email OTP verification. Hospitals and doctors are verified directly by institutional onboarding.",
    icon: UserCheck,
  },
  {
    step: "02",
    title: "Discover Specialists & Hospitals",
    description:
      "Filter verified doctors by city, specialization, experience, and transparent consultation fees across accredited partner hospitals.",
    icon: Stethoscope,
  },
  {
    step: "03",
    title: "Book & Track Care Live",
    description:
      "Reserve an appointment slot, track real-time doctor confirmation, and manage your medical timeline from one unified dashboard.",
    icon: CalendarCheck,
  },
];

const FEATURES = [
  {
    title: "Role-Isolated Dashboards",
    description:
      "Dedicated workspaces for Patients, Doctors, Hospitals, and System Admins with strict JWT cookie guards.",
    icon: Lock,
  },
  {
    title: "Verified Clinical Network",
    description:
      "Every hospital is registered by SmartCare Admins and every doctor is credentialed by their affiliated hospital.",
    icon: ShieldCheck,
  },
  {
    title: "Transparent Availability",
    description:
      "Inspect weekly consultation schedules, department rosters, and clear fee structures before booking.",
    icon: Clock,
  },
  {
    title: "Modular Smart Health Grid",
    description:
      "Built to expand seamlessly into Diagnostics, E-Pharmacy, Emergency SOS, Baby Care, and AI Triage.",
    icon: Sparkles,
  },
];

export default function HomePage() {
  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-sky-50 via-white to-teal-50/70 py-16 sm:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <FadeIn className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-white/90 px-4 py-1.5 text-xs font-semibold text-sky-700 shadow-sm">
              <HeartPulse className="h-4 w-4 text-teal-600" aria-hidden="true" />
              Intelligent Healthcare Ecosystem
            </div>
            <h1 className="font-heading text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl text-balance">
              Connected Care for{" "}
              <span className="bg-gradient-to-r from-sky-600 to-teal-600 bg-clip-text text-transparent">
                Patients, Doctors & Hospitals
              </span>
            </h1>
            <p className="max-w-2xl text-lg leading-relaxed text-slate-600">
              Swasthya Kavach unifies verified specialist discovery, hospital care
              coordination, and secure appointment workflows in one clean,
              patient-first medical platform.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Button size="lg" asChild>
                <Link href="/signup">
                  Get Started
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="/doctors">
                  <Stethoscope className="h-4 w-4 text-sky-600" aria-hidden="true" />
                  Find a Doctor
                </Link>
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-6 pt-3 text-sm text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-teal-600" aria-hidden="true" />
                OTP-Verified Patient Accounts
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-teal-600" aria-hidden="true" />
                Hospital-Credentialed Doctors
              </span>
            </div>
          </FadeIn>

          <FadeIn delay={0.12} className="lg:col-span-5">
            <div className="rounded-2xl border border-sky-100 bg-white p-6 shadow-soft">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-100 text-sky-600">
                    <Hospital className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="font-heading text-sm font-semibold text-slate-900">
                      Swasthya Kavach Care Command
                    </p>
                    <p className="text-xs text-slate-500">Live Network Overview</p>
                  </div>
                </div>
                <Badge variant="teal">24/7 Active</Badge>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-sky-50/70 p-4 border border-sky-100">
                  <p className="text-xs font-medium text-sky-700">Specialists Online</p>
                  <p className="mt-1 font-heading text-2xl font-bold text-slate-900">850+</p>
                  <p className="mt-0.5 text-xs text-slate-500">Across 24 departments</p>
                </div>
                <div className="rounded-xl bg-teal-50/70 p-4 border border-teal-100">
                  <p className="text-xs font-medium text-teal-700">Care Satisfaction</p>
                  <p className="mt-1 font-heading text-2xl font-bold text-slate-900">98.4%</p>
                  <p className="mt-0.5 text-xs text-slate-500">Verified patient feedback</p>
                </div>
              </div>

              <div className="mt-4 space-y-2.5 rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Quick Portal Access
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/login"
                    className="rounded-lg bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm border border-slate-200 hover:border-sky-300 hover:text-sky-700"
                  >
                    Patient Portal →
                  </Link>
                  <Link
                    href="/login/doctor"
                    className="rounded-lg bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm border border-slate-200 hover:border-sky-300 hover:text-sky-700"
                  >
                    Doctor Portal →
                  </Link>
                  <Link
                    href="/login/hospital"
                    className="rounded-lg bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm border border-slate-200 hover:border-sky-300 hover:text-sky-700"
                  >
                    Hospital Portal →
                  </Link>
                  <Link
                    href="/hospitals"
                    className="rounded-lg bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm border border-slate-200 hover:border-sky-300 hover:text-sky-700"
                  >
                    Hospitals List →
                  </Link>
                </div>
              </div>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* Stats Strip */}
      <section className="border-y border-slate-100 bg-white py-10">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 sm:px-6 lg:grid-cols-4 lg:px-8">
          {STATS.map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-slate-100 bg-gradient-to-b from-sky-50/40 to-white p-5 text-center shadow-sm"
            >
              <p className="font-heading text-3xl font-bold text-sky-600">
                {stat.value}
              </p>
              <p className="mt-1 text-sm font-medium text-slate-600">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 7 Services Overview */}
      <section className="bg-sky-50/40 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <Badge variant="default">7 Integrated Modules</Badge>
              <h2 className="mt-3 font-heading text-3xl font-bold text-slate-900">
                Complete Digital Healthcare Suite
              </h2>
              <p className="mt-2 max-w-2xl text-slate-600">
                From live doctor bookings today to upcoming AI triage, smart
                diagnostics, pharmacy, and city-level health telemetry.
              </p>
            </div>
            <Button variant="outline" asChild>
              <Link href="/services">Explore All Modules</Link>
            </Button>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {SERVICE_MODULES.map((svc, i) => (
              <FadeIn key={svc.slug} delay={i * 0.04}>
                <Card className="h-full transition-all hover:-translate-y-0.5 hover:border-sky-200 hover:shadow-soft">
                  <CardContent className="flex h-full flex-col p-6">
                    <div className="flex items-start justify-between gap-2">
                      <div
                        className={`flex h-12 w-12 items-center justify-center rounded-xl border ${svc.color}`}
                      >
                        <ServiceIcon name={svc.iconName} className="h-6 w-6" />
                      </div>
                      <Badge variant={svc.status === "Active" ? "teal" : "neutral"}>
                        {svc.status}
                      </Badge>
                    </div>
                    <h3 className="mt-4 font-heading text-lg font-semibold text-slate-900">
                      {svc.title}
                    </h3>
                    <p className="mt-1.5 flex-1 text-sm leading-relaxed text-slate-600">
                      {svc.description}
                    </p>
                    <Link
                      href={`/services/${svc.slug}`}
                      className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-sky-600 hover:text-sky-700"
                    >
                      Learn more
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </CardContent>
                </Card>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <Badge variant="teal">Simple Care Journey</Badge>
            <h2 className="mt-3 font-heading text-3xl font-bold text-slate-900">
              How Swasthya Kavach Works
            </h2>
            <p className="mt-2 text-slate-600">
              Three streamlined steps from registration to confirmed specialist care.
            </p>
          </div>
          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.step} className="border-sky-100 bg-gradient-to-b from-sky-50/40 to-white">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-500 text-white shadow-sm">
                        <Icon className="h-6 w-6" aria-hidden="true" />
                      </div>
                      <span className="font-heading text-3xl font-bold text-sky-200">
                        {item.step}
                      </span>
                    </div>
                    <h3 className="mt-5 font-heading text-lg font-semibold text-slate-900">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {item.description}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Key Features */}
      <section className="bg-teal-50/40 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5 space-y-4">
              <Badge variant="default">Platform Architecture</Badge>
              <h2 className="font-heading text-3xl font-bold text-slate-900">
                Built for Clinical Trust & Security
              </h2>
              <p className="text-slate-600 leading-relaxed">
                Swasthya Kavach enforces strict role verification, encrypted httpOnly
                JWT sessions, rate-limited authentication, and clean hospital-to-doctor
                credentialing.
              </p>
              <Button asChild>
                <Link href="/about">Discover Our Mission</Link>
              </Button>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:col-span-7">
              {FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <Card key={feat.title}>
                    <CardContent className="p-6">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <h3 className="mt-4 font-heading text-base font-semibold text-slate-900">
                        {feat.title}
                      </h3>
                      <p className="mt-1.5 text-sm text-slate-600">
                        {feat.description}
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="font-heading text-3xl font-bold text-slate-900">
              Trusted Across the Care Continuum
            </h2>
            <p className="mt-2 text-slate-600">
              What patients, physicians, and hospital teams experience with Swasthya Kavach.
            </p>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <Card key={t.name} className="bg-slate-50/50">
                <CardContent className="flex h-full flex-col justify-between p-6">
                  <p className="text-sm leading-relaxed text-slate-700">
                    &ldquo;{t.quote}&rdquo;
                  </p>
                  <div className="mt-5 border-t border-slate-200 pt-4">
                    <p className="font-heading text-sm font-semibold text-slate-900">
                      {t.name}
                    </p>
                    <p className="text-xs text-sky-700">{t.role}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section className="bg-sky-50/40 py-16 sm:py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="font-heading text-3xl font-bold text-slate-900">
              Frequently Asked Questions
            </h2>
            <p className="mt-2 text-slate-600">
              Everything you need to know about Swasthya Kavach accounts and portals.
            </p>
          </div>
          <Accordion type="single" collapsible className="mt-8 space-y-3">
            {FAQS.map((item, idx) => (
              <AccordionItem key={item.q} value={`faq-${idx}`}>
                <AccordionTrigger>{item.q}</AccordionTrigger>
                <AccordionContent>{item.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl bg-gradient-to-r from-sky-600 to-teal-600 px-6 py-12 text-center text-white shadow-soft sm:px-12">
            <h2 className="font-heading text-3xl font-bold">
              Ready for Smarter, Safer Healthcare?
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-sky-100">
              Create your verified patient account in under two minutes or browse
              accredited doctors and hospitals across our network.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-4">
              <Button
                size="lg"
                className="bg-white text-sky-700 hover:bg-sky-50 from-white to-white"
                asChild
              >
                <Link href="/signup">Create Patient Account</Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="border-white/50 bg-transparent text-white hover:bg-white/10"
                asChild
              >
                <Link href="/contact">Contact Support</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
