export interface ServiceModule {
  slug: string;
  title: string;
  tagline: string;
  description: string;
  iconName:
    | "Microscope"
    | "Baby"
    | "Ambulance"
    | "Pill"
    | "Stethoscope"
    | "HeartPulse"
    | "Hospital";
  color: string;
  status: "Active" | "Coming Soon";
  highlights: string[];
}

export const SERVICE_MODULES: ServiceModule[] = [
  {
    slug: "diagnostics",
    title: "Smart Diagnostics",
    tagline: "Lab booking, digital pathology reports & trend insights",
    description:
      "Schedule home sample collections, view structured blood panels, and track diagnostic markers securely across partner labs.",
    iconName: "Microscope",
    color: "bg-sky-50 text-sky-600 border-sky-100",
    status: "Coming Soon",
    highlights: [
      "Home sample pickup scheduling",
      "Unified digital lab reports",
      "Biomarker history tracking",
    ],
  },
  {
    slug: "baby-care",
    title: "Baby & Maternal Care",
    tagline: "Vaccination trackers, growth charts & pediatric consults",
    description:
      "Dedicated pediatric milestones, immunization reminders, and instant access to verified neonatologists and pediatricians.",
    iconName: "Baby",
    color: "bg-teal-50 text-teal-600 border-teal-100",
    status: "Coming Soon",
    highlights: [
      "WHO immunization schedule alerts",
      "Growth & nutrition logs",
      "Pediatric video follow-ups",
    ],
  },
  {
    slug: "emergency",
    title: "Emergency & Ambulance SOS",
    tagline: "One-tap ambulance dispatch & live ER bed routing",
    description:
      "Rapid emergency triage connecting patients with nearest equipped ambulances and trauma-ready hospitals in real time.",
    iconName: "Ambulance",
    color: "bg-rose-50 text-rose-600 border-rose-100",
    status: "Coming Soon",
    highlights: [
      "Nearest ambulance dispatch",
      "Real-time ER bed availability",
      "Emergency contact SOS alerts",
    ],
  },
  {
    slug: "pharmacy",
    title: "E-Pharmacy & Refills",
    tagline: "Verified prescriptions, doorstep delivery & pill reminders",
    description:
      "Order genuine medicines directly from hospital-verified prescriptions with automated chronic care refill reminders.",
    iconName: "Pill",
    color: "bg-emerald-50 text-emerald-600 border-emerald-100",
    status: "Coming Soon",
    highlights: [
      "Digital prescription verification",
      "Dosage & refill reminders",
      "Express local pharmacy dispatch",
    ],
  },
  {
    slug: "digital-healthcare",
    title: "Digital Healthcare & Booking",
    tagline: "Verified doctors, hospitals & seamless appointment scheduling",
    description:
      "Search specialists across accredited hospitals, inspect fee transparency and weekly availability, and book instant consultations.",
    iconName: "Stethoscope",
    color: "bg-sky-50 text-sky-600 border-sky-100",
    status: "Active",
    highlights: [
      "Instant doctor & hospital discovery",
      "Real-time appointment status tracking",
      "Role-isolated clinical dashboards",
    ],
  },
  {
    slug: "personal-health-assistant",
    title: "Personal Health Assistant",
    tagline: "Guided symptom check & preventive wellness coaching",
    description:
      "A smart companion to organize medical history, medication schedules, and pre-visit symptom summaries for your doctor.",
    iconName: "HeartPulse",
    color: "bg-teal-50 text-teal-600 border-teal-100",
    status: "Coming Soon",
    highlights: [
      "Structured pre-visit summaries",
      "Preventive checkup nudges",
      "Unified personal health timeline",
    ],
  },
  {
    slug: "smart-city-dashboard",
    title: "Smart City Health Grid",
    tagline: "City-wide hospital capacity & public health intelligence",
    description:
      "Aggregated capacity monitoring for municipal health teams to coordinate ICU beds, specialist coverage, and seasonal readiness.",
    iconName: "Hospital",
    color: "bg-cyan-50 text-cyan-700 border-cyan-100",
    status: "Coming Soon",
    highlights: [
      "Regional hospital capacity overview",
      "Department load balancing",
      "Public health trend telemetry",
    ],
  },
];

export const HEALTH_TIPS = [
  {
    id: "heart-health-daily",
    category: "Cardiology",
    readTime: "4 min read",
    date: "Dec 2026",
    title: "5 Daily Habits That Quietly Lower Blood Pressure",
    summary:
      "Simple, evidence-backed routines—from brisk 20-minute post-meal walks to potassium-rich meals—that protect cardiovascular health.",
    author: "Dr. Aarav Mehta, MD Cardiology",
  },
  {
    id: "sleep-immunity",
    category: "Preventive Care",
    readTime: "5 min read",
    date: "Nov 2026",
    title: "Why Consistent Sleep Schedules Supercharge Immunity",
    summary:
      "Irregular bedtimes disrupt circadian immune regulation. Learn how anchoring wake-up times improves recovery and metabolic balance.",
    author: "Dr. Priya Nair, Internal Medicine",
  },
  {
    id: "pediatric-hydration",
    category: "Child Care",
    readTime: "3 min read",
    date: "Nov 2026",
    title: "Seasonal Fever & Hydration Guide for Parents",
    summary:
      "Recognize early dehydration warning signs in toddlers and know exactly when to schedule a pediatric evaluation.",
    author: "Dr. Rohan Kulkarni, Pediatrics",
  },
  {
    id: "diabetes-monitoring",
    category: "Endocrinology",
    readTime: "6 min read",
    date: "Oct 2026",
    title: "Understanding HbA1c vs. Daily Fasting Glucose",
    summary:
      "Why single morning readings never tell the full metabolic story, and how quarterly lab checks keep long-term care on track.",
    author: "Dr. Sneha Iyer, Endocrinology",
  },
  {
    id: "ergonomics-desk",
    category: "Orthopedics",
    readTime: "4 min read",
    date: "Oct 2026",
    title: "The 30-30 Desk Rule for Neck and Lower Back Relief",
    summary:
      "Micro-movement breaks every 30 minutes reduce cervical disc strain far more effectively than an expensive ergonomic chair alone.",
    author: "Dr. Vikram Rao, Orthopedics",
  },
  {
    id: "annual-screening",
    category: "Diagnostics",
    readTime: "5 min read",
    date: "Sep 2026",
    title: "Essential Preventive Blood Panels After Age 30",
    summary:
      "A practical checklist covering lipid profile, thyroid function, vitamin D, and kidney markers to discuss at your annual checkup.",
    author: "Swasthya Kavach Clinical Editorial",
  },
];

export const TESTIMONIALS = [
  {
    name: "Ananya Sharma",
    role: "Patient, Bengaluru",
    quote:
      "Booking a cardiologist at Apollo Care took under two minutes. Seeing transparent consultation fees and instant confirmation removed all the usual phone-call stress.",
  },
  {
    name: "Dr. Karthik Menon",
    role: "Senior Physician",
    quote:
      "The Doctor Portal gives me a clean view of daily appointments, patient history, and availability controls without clutter.",
  },
  {
    name: "Mercy General Hospital",
    role: "Hospital Administration",
    quote:
      "Onboarding our specialists with verified credentials and managing department rosters in one place streamlined our outpatient desk immediately.",
  },
];

export const FAQS = [
  {
    q: "How do I create a patient account on Swasthya Kavach?",
    a: "Click Sign Up, enter your details, and verify your email with the 6-digit OTP code. Your account is only created once your email ownership is verified.",
  },
  {
    q: "Can doctors or hospitals self-register on Swasthya Kavach?",
    a: "No. To protect clinical integrity, Hospitals are onboarded exclusively by Swasthya Kavach Admins, and Doctors are registered and verified directly by their affiliated Hospital.",
  },
  {
    q: "How are appointments confirmed?",
    a: "When you book a slot from your User Dashboard, the request appears immediately in the doctor's appointment queue as Pending. Once accepted, its status updates to Confirmed.",
  },
  {
    q: "When will Diagnostics, Pharmacy, Emergency SOS, and AI Assistant go live?",
    a: "Phase 1 delivers the core Public Platform, Role-Based Security, Hospital/Doctor Onboarding, and Appointment Workflows. Phase 2 will activate AI triage, Diagnostics, Pharmacy, and Emergency SOS.",
  },
];
