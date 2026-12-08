"use client";

import * as React from "react";
import Link from "next/link";
import {
  Activity,
  Ambulance,
  Baby,
  Bot,
  Building2,
  CalendarCheck,
  CalendarClock,
  ClipboardList,
  Clock,
  Copy,
  ExternalLink,
  FileText,
  Info,
  LayoutDashboard,
  Microscope,
  Phone,
  Pill,
  Search,
  Settings,
  Stethoscope,
  Trash2,
  Upload,
  User as UserIcon,
  Video,
} from "lucide-react";
import {
  DashboardShell,
  type DashboardNavItem,
} from "@/components/dashboard/dashboard-shell";
import { StatCard } from "@/components/dashboard/stat-card";
import { ChangePasswordCard } from "@/components/dashboard/change-password-card";
import { DataTable } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { useLiveQuery } from "@/hooks/use-live-query";
import { PrescriptionViewer } from "@/components/consultation/prescription-viewer";
import type { SavedPrescription } from "@/components/consultation/prescription-form";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { PublicDoctor } from "@/components/public/doctors-directory";

interface UserAppointment {
  _id: string;
  date: string;
  slot: string;
  reason: string;
  status: string;
  consultationType: "in-person" | "video" | "audio";
  meetingLink?: string;
  rejectReason?: string;
  callStatus?: string;
  callDuration?: number;
  notes: string;
  doctorName: string;
  specialization: string;
  fee: number;
  hospitalName: string;
  hospitalCity: string;
  prescription: SavedPrescription | null;
}

interface PatientVital {
  _id?: string;
  recordedAt: string;
  bp?: string;
  heartRate?: string;
  temp?: string;
  weight?: string;
  note?: string;
}

interface PatientReport {
  _id: string;
  title: string;
  category: string;
  fileName: string;
  fileUrl: string;
  mimeType: string;
  fileSize: number;
  uploadedAt: string;
}

interface UserOverviewData {
  profile: {
    id: string;
    name: string;
    email: string;
    phone: string;
    gender: string;
    dob: string;
    bloodGroup: string;
    allergies: string;
    chronicConditions: string;
  };
  vitals: PatientVital[];
  reports: PatientReport[];
  stats: {
    totalAppointments: number;
    upcomingCount: number;
    completedCount: number;
    remindersCount: number;
  };
  appointments: UserAppointment[];
}

const SLOTS = [
  "09:30 AM",
  "10:30 AM",
  "11:30 AM",
  "02:00 PM",
  "03:30 PM",
  "05:00 PM",
];

const PLACEHOLDER_MODULES: Record<string, { title: string; desc: string }> = {
  emergency: {
    title: "Emergency SOS & Ambulance Dispatch",
    desc: "One-tap ambulance dispatch, live GPS routing, and automatic ER bed reservation will launch in Phase 2.",
  },
  pharmacy: {
    title: "E-Pharmacy & Prescription Refills",
    desc: "Order verified medicines directly from your digital prescriptions with refill reminders in Phase 2.",
  },
  diagnostics: {
    title: "Smart Diagnostics & Lab Reports",
    desc: "Home sample pickup booking and automated lab trend visualization will be unlocked in Phase 2.",
  },
  "baby-care": {
    title: "Baby & Maternal Care Tracker",
    desc: "WHO vaccination timelines, pediatric growth logs, and child wellness alerts are coming in Phase 2.",
  },
  "ai-assistant": {
    title: "Personal AI Health Assistant",
    desc: "AI-powered symptom triage and pre-consultation health summaries will arrive in the AI/ML phase.",
  },
};

export default function UserDashboardPage() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = React.useState("overview");
  const [data, setData] = React.useState<UserOverviewData | null>(null);
  const [doctors, setDoctors] = React.useState<PublicDoctor[]>([]);
  const [docSearch, setDocSearch] = React.useState("");
  const [docSpec, setDocSpec] = React.useState("all");

  // Profile form state
  const [profileName, setProfileName] = React.useState("");
  const [profilePhone, setProfilePhone] = React.useState("");
  const [profileGender, setProfileGender] = React.useState("Male");
  const [profileDob, setProfileDob] = React.useState("");
  const [bloodGroup, setBloodGroup] = React.useState("");
  const [allergies, setAllergies] = React.useState("");
  const [chronicConditions, setChronicConditions] = React.useState("");
  const [savingProfile, setSavingProfile] = React.useState(false);

  // Booking dialog state
  const [bookingDoc, setBookingDoc] = React.useState<PublicDoctor | null>(null);
  const [bookDate, setBookDate] = React.useState("");
  const [bookSlot, setBookSlot] = React.useState(SLOTS[0]);
  const [bookType, setBookType] = React.useState<"in-person" | "video" | "audio">("video");
  const [bookReason, setBookReason] = React.useState("");
  const [bookingSubmitting, setBookingSubmitting] = React.useState(false);

  // Vitals form state
  const [vBp, setVBp] = React.useState("");
  const [vHr, setVHr] = React.useState("");
  const [vTemp, setVTemp] = React.useState("");
  const [vWeight, setVWeight] = React.useState("");
  const [vNote, setVNote] = React.useState("");
  const [savingVital, setSavingVital] = React.useState(false);

  // Report upload state
  const [repTitle, setRepTitle] = React.useState("");
  const [repCat, setRepCat] = React.useState("Lab Report");
  const [repFile, setRepFile] = React.useState<File | null>(null);
  const [uploadingReport, setUploadingReport] = React.useState(false);

  // Prescription modal & cancel confirm
  const [viewRxApt, setViewRxApt] = React.useState<UserAppointment | null>(null);
  const [cancelId, setCancelId] = React.useState<string | null>(null);
  const [cancelling, setCancelling] = React.useState(false);

  const profileHydratedRef = React.useRef(false);

  const { loading, mutate } = useLiveQuery(
    async () => {
      const [ovRes, docRes] = await Promise.all([
        fetch("/api/dashboard/user/overview", { cache: "no-store" }),
        fetch("/api/public/doctors", { cache: "no-store" }),
      ]);
      if (ovRes.ok) {
        const ov: UserOverviewData = await ovRes.json();
        setData(ov);
        if (!profileHydratedRef.current) {
          profileHydratedRef.current = true;
          setProfileName(ov.profile.name);
          setProfilePhone(ov.profile.phone);
          setProfileGender(ov.profile.gender || "Male");
          setProfileDob(ov.profile.dob || "");
          setBloodGroup(ov.profile.bloodGroup || "");
          setAllergies(ov.profile.allergies || "");
          setChronicConditions(ov.profile.chronicConditions || "");
        }
      }
      if (docRes.ok) {
        const dj = await docRes.json();
        setDoctors(dj.doctors || []);
      }
      return true;
    },
    { refreshInterval: 5000 }
  );

  const loadData = React.useCallback(async () => {
    await mutate();
  }, [mutate]);

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get("tab");
    if (tab) setActiveTab(tab);
  }, []);

  const navItems: DashboardNavItem[] = [
    { id: "overview", label: "Overview", icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: "find-doctors", label: "Find Doctors", icon: <Stethoscope className="h-4 w-4" /> },
    { id: "appointments", label: "My Appointments", icon: <CalendarCheck className="h-4 w-4" /> },
    { id: "history", label: "Medical History", icon: <ClipboardList className="h-4 w-4" /> },
    { id: "profile", label: "My Profile", icon: <UserIcon className="h-4 w-4" /> },
    { id: "settings", label: "Settings", icon: <Settings className="h-4 w-4" /> },
    { id: "emergency", label: "Emergency SOS", icon: <Ambulance className="h-4 w-4" />, badge: "Soon" },
    { id: "pharmacy", label: "Pharmacy", icon: <Pill className="h-4 w-4" />, badge: "Soon" },
    { id: "diagnostics", label: "Diagnostics", icon: <Microscope className="h-4 w-4" />, badge: "Soon" },
    { id: "baby-care", label: "Baby Care", icon: <Baby className="h-4 w-4" />, badge: "Soon" },
    { id: "ai-assistant", label: "AI Assistant", icon: <Bot className="h-4 w-4" />, badge: "Soon" },
  ];

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/dashboard/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: profileName,
          phone: profilePhone,
          gender: profileGender,
          dob: profileDob,
          bloodGroup,
          allergies,
          chronicConditions,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Update failed", description: json.error, variant: "error" });
        return;
      }
      toast({ title: "Profile saved", variant: "success" });
      await loadData();
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleBookAppointment(e: React.FormEvent) {
    e.preventDefault();
    if (!bookingDoc) return;
    setBookingSubmitting(true);
    try {
      const res = await fetch("/api/dashboard/user/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          doctorId: bookingDoc._id,
          date: bookDate,
          slot: bookSlot,
          consultationType: bookType,
          reason: bookReason,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Booking failed", description: json.error, variant: "error" });
        return;
      }
      toast({
        title: "Appointment requested",
        description: "Sent live to the doctor for confirmation.",
        variant: "success",
      });
      setBookingDoc(null);
      setBookReason("");
      await loadData();
      setActiveTab("appointments");
    } finally {
      setBookingSubmitting(false);
    }
  }

  async function handleCancelAppointment() {
    if (!cancelId) return;
    setCancelling(true);
    try {
      const res = await fetch(`/api/dashboard/user/appointments/${cancelId}`, {
        method: "PATCH",
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Cannot cancel", description: json.error, variant: "error" });
      } else {
        toast({ title: "Appointment cancelled", variant: "success" });
        await loadData();
      }
    } finally {
      setCancelling(false);
      setCancelId(null);
    }
  }

  async function handleAddVital(e: React.FormEvent) {
    e.preventDefault();
    setSavingVital(true);
    try {
      const res = await fetch("/api/dashboard/user/vitals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bp: vBp,
          heartRate: vHr,
          temp: vTemp,
          weight: vWeight,
          note: vNote,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Failed", description: json.error, variant: "error" });
        return;
      }
      toast({ title: "Vitals logged", variant: "success" });
      setVBp("");
      setVHr("");
      setVTemp("");
      setVWeight("");
      setVNote("");
      await loadData();
    } finally {
      setSavingVital(false);
    }
  }

  async function handleUploadReport(e: React.FormEvent) {
    e.preventDefault();
    if (!repFile) {
      toast({ title: "Select a PDF or image file first", variant: "error" });
      return;
    }
    setUploadingReport(true);
    try {
      const fd = new FormData();
      fd.append("title", repTitle || repFile.name);
      fd.append("category", repCat);
      fd.append("file", repFile);
      const res = await fetch("/api/reports", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Upload failed", description: json.error, variant: "error" });
        return;
      }
      toast({ title: "Report uploaded", variant: "success" });
      setRepTitle("");
      setRepFile(null);
      await loadData();
    } finally {
      setUploadingReport(false);
    }
  }

  async function handleDeleteReport(id: string) {
    const res = await fetch(`/api/reports/file/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast({ title: "Report removed", variant: "default" });
      await loadData();
    }
  }

  const specializations = React.useMemo(
    () => Array.from(new Set(doctors.map((d) => d.specialization))).sort(),
    [doctors]
  );

  const filteredDoctors = React.useMemo(() => {
    const q = docSearch.trim().toLowerCase();
    return doctors.filter((d) => {
      if (docSpec !== "all" && d.specialization !== docSpec) return false;
      if (!q) return true;
      return `${d.name} ${d.specialization} ${d.hospital.name} ${d.hospital.city}`
        .toLowerCase()
        .includes(q);
    });
  }, [doctors, docSearch, docSpec]);

  const completedVisits = React.useMemo(
    () => (data?.appointments || []).filter((a) => a.status === "completed"),
    [data]
  );

  const typeIcon = (t: string) =>
    t === "video" ? (
      <Video className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
    ) : t === "audio" ? (
      <Phone className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
    ) : (
      <Building2 className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
    );

  return (
    <DashboardShell
      role="user"
      userName={data?.profile.name || "Patient"}
      userEmail={data?.profile.email || ""}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Upcoming Appointments"
              value={data?.stats.upcomingCount ?? 0}
              subtitle="Pending & confirmed"
              icon={<CalendarClock className="h-6 w-6" />}
              accent="sky"
            />
            <StatCard
              title="Completed Visits"
              value={data?.stats.completedCount ?? 0}
              subtitle="Consultations done"
              icon={<CalendarCheck className="h-6 w-6" />}
              accent="teal"
            />
            <StatCard
              title="Uploaded Reports"
              value={data?.reports.length ?? 0}
              subtitle="Lab & scan PDFs"
              icon={<FileText className="h-6 w-6" />}
              accent="emerald"
            />
            <StatCard
              title="Active Reminders"
              value={data?.stats.remindersCount ?? 0}
              subtitle="Scheduled visits"
              icon={<Clock className="h-6 w-6" />}
              accent="amber"
            />
          </div>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-4">
              <div>
                <CardTitle>Recent Appointments</CardTitle>
                <CardDescription>
                  Updates in real time as your doctor confirms or starts calls.
                </CardDescription>
              </div>
              <Button size="sm" onClick={() => setActiveTab("find-doctors")}>
                Book New Visit
              </Button>
            </CardHeader>
            <CardContent>
              <DataTable
                caption="Recent appointments"
                data={(data?.appointments || []).slice(0, 5)}
                loading={loading}
                rowKey={(r) => r._id}
                emptyMessage="No appointments yet. Click 'Book New Visit' to schedule with a specialist."
                columns={[
                  { key: "doctor", header: "Doctor", render: (r) => <span className="font-semibold text-slate-900">{r.doctorName}</span> },
                  {
                    key: "type",
                    header: "Mode",
                    render: (r) => (
                      <span className="inline-flex items-center gap-1.5">
                        {typeIcon(r.consultationType)}
                        <StatusBadge status={r.consultationType} />
                      </span>
                    ),
                  },
                  { key: "when", header: "Date & Slot", render: (r) => `${r.date} · ${r.slot}` },
                  { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
                ]}
              />
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === "find-doctors" && (
        <div className="space-y-6">
          <Card>
            <CardContent className="grid gap-4 p-5 sm:grid-cols-3">
              <div className="sm:col-span-2 relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  type="search"
                  placeholder="Search doctor, hospital, or city..."
                  value={docSearch}
                  onChange={(e) => setDocSearch(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={docSpec} onValueChange={setDocSpec}>
                <SelectTrigger aria-label="Filter specialization">
                  <SelectValue placeholder="All Specialties" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Specialties</SelectItem>
                  {specializations.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredDoctors.map((doc) => (
              <Card key={doc._id}>
                <CardContent className="p-6 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Badge variant="teal">{doc.specialization}</Badge>
                      <h2 className="mt-2 font-heading text-lg font-semibold text-slate-900">
                        {doc.name}
                      </h2>
                      <p className="text-xs text-slate-500">
                        {doc.qualification} · {doc.experience} yrs exp
                      </p>
                    </div>
                    <span className="font-heading text-sm font-bold text-sky-700">
                      {formatCurrency(doc.fee)}
                    </span>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600 space-y-1">
                    <p className="font-semibold text-slate-800">{doc.hospital.name}</p>
                    <p>{doc.hospital.city}, {doc.hospital.state}</p>
                    <p>
                      Available: {doc.availability.days.join(", ")} ({doc.availability.startTime} – {doc.availability.endTime})
                    </p>
                  </div>
                  <Button
                    className="w-full"
                    onClick={() => {
                      setBookingDoc(doc);
                      setBookDate(new Date().toISOString().split("T")[0]);
                    }}
                  >
                    Book Appointment
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {activeTab === "appointments" && (
        <Card>
          <CardHeader>
            <CardTitle>My Appointments & Call Logs</CardTitle>
            <CardDescription>
              Join active teleconsultations, download prescriptions, or cancel upcoming visits.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DataTable
              caption="My appointments"
              data={data?.appointments || []}
              loading={loading}
              rowKey={(r) => r._id}
              searchPlaceholder="Search doctor, hospital, or status..."
              searchFilter={(r, q) =>
                `${r.doctorName} ${r.hospitalName} ${r.specialization} ${r.status} ${r.consultationType}`
                  .toLowerCase()
                  .includes(q)
              }
              columns={[
                {
                  key: "doctor",
                  header: "Doctor",
                  render: (r) => (
                    <div>
                      <p className="font-semibold text-slate-900">{r.doctorName}</p>
                      <p className="text-xs text-slate-500">{r.specialization}</p>
                    </div>
                  ),
                },
                {
                  key: "type",
                  header: "Type",
                  render: (r) => (
                    <span className="inline-flex items-center gap-1.5">
                      {typeIcon(r.consultationType)}
                      <StatusBadge status={r.consultationType} />
                    </span>
                  ),
                },
                { key: "date", header: "Date & Slot", render: (r) => `${r.date} · ${r.slot}` },
                {
                  key: "status",
                  header: "Status & Call Log",
                  render: (r) => (
                    <div className="space-y-1">
                      <StatusBadge status={r.status} />
                      {r.rejectReason && (
                        <p className="text-xs text-rose-700">Reason: {r.rejectReason}</p>
                      )}
                      {r.callStatus && r.callStatus !== "idle" && (
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                          <StatusBadge status={r.callStatus} />
                          {r.callDuration ? <span>({r.callDuration}s)</span> : null}
                        </div>
                      )}
                    </div>
                  ),
                },
                {
                  key: "actions",
                  header: "Actions",
                  render: (r) => (
                    <div className="flex flex-wrap gap-1.5">
                      {r.status === "confirmed" &&
                        (r.consultationType === "video" ||
                          r.consultationType === "audio") && (
                          <>
                            {r.meetingLink ? (
                              <Button size="sm" variant="teal" asChild>
                                <a
                                  href={r.meetingLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" />
                                  Join Google Meet
                                </a>
                              </Button>
                            ) : (
                              <Button size="sm" variant="teal" asChild>
                                <Link href={`/consultation/${r._id}`}>
                                  {r.consultationType === "video" ? (
                                    <Video className="h-3.5 w-3.5" />
                                  ) : (
                                    <Phone className="h-3.5 w-3.5" />
                                  )}
                                  {r.consultationType === "video"
                                    ? "Join Video Call"
                                    : "Join Audio Call"}
                                </Link>
                              </Button>
                            )}
                            <Button size="sm" variant="outline" asChild>
                              <Link href={`/consultation/${r._id}`}>Room & Rx</Link>
                            </Button>
                            {r.meetingLink && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  navigator.clipboard.writeText(r.meetingLink || "");
                                  toast({
                                    title: "Google Meet link copied",
                                    description: r.meetingLink,
                                    variant: "success",
                                  });
                                }}
                              >
                                <Copy className="h-3.5 w-3.5" />
                                Copy Meet
                              </Button>
                            )}
                          </>
                        )}
                      {r.prescription && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => setViewRxApt(r)}
                        >
                          Prescription
                        </Button>
                      )}
                      {(r.status === "pending" || r.status === "confirmed") &&
                        r.callStatus !== "active" && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setCancelId(r._id)}
                          >
                            Cancel
                          </Button>
                        )}
                    </div>
                  ),
                },
              ]}
            />
          </CardContent>
        </Card>
      )}

      {activeTab === "history" && (
        <div className="space-y-6">
          <div className="flex items-start gap-2.5 rounded-2xl border border-sky-200 bg-sky-50/70 p-4 text-sm text-sky-900">
            <Info className="h-5 w-5 shrink-0 text-sky-600 mt-0.5" aria-hidden="true" />
            <p>
              <strong>Privacy Notice:</strong> Your history is visible to your
              doctor for your booked appointments. Hospital administrators only
              see appointment counts and statuses.
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Add Vitals / Notes */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-teal-600" />
                  Log Vitals & Health Notes
                </CardTitle>
                <CardDescription>
                  Share recent blood pressure, heart rate, or symptoms with your doctor.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <form onSubmit={handleAddVital} className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      placeholder="BP (e.g. 120/80)"
                      value={vBp}
                      onChange={(e) => setVBp(e.target.value)}
                    />
                    <Input
                      placeholder="Heart Rate (72 bpm)"
                      value={vHr}
                      onChange={(e) => setVHr(e.target.value)}
                    />
                    <Input
                      placeholder="Temp (98.6 F)"
                      value={vTemp}
                      onChange={(e) => setVTemp(e.target.value)}
                    />
                    <Input
                      placeholder="Weight (68 kg)"
                      value={vWeight}
                      onChange={(e) => setVWeight(e.target.value)}
                    />
                  </div>
                  <Textarea
                    required
                    placeholder="Observation or symptom note..."
                    value={vNote}
                    onChange={(e) => setVNote(e.target.value)}
                  />
                  <Button type="submit" disabled={savingVital} size="sm">
                    {savingVital ? "Saving..." : "Add Vitals Entry"}
                  </Button>
                </form>

                <div className="space-y-2 border-t border-slate-100 pt-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Recorded Vitals ({data?.vitals.length ?? 0})
                  </p>
                  {(data?.vitals || []).slice(0, 4).map((v, idx) => (
                    <div
                      key={v._id || idx}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs space-y-1"
                    >
                      <span className="text-slate-400">{formatDate(v.recordedAt)}</span>
                      <div className="flex flex-wrap gap-3 font-medium text-slate-800">
                        {v.bp && <span>BP: {v.bp}</span>}
                        {v.heartRate && <span>HR: {v.heartRate}</span>}
                        {v.temp && <span>Temp: {v.temp}</span>}
                        {v.weight && <span>Wt: {v.weight}</span>}
                      </div>
                      {v.note && <p className="text-slate-600">{v.note}</p>}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Upload Medical Reports */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Upload className="h-5 w-5 text-sky-600" />
                  Medical Reports & Files
                </CardTitle>
                <CardDescription>
                  Upload lab results or scans (PDF, PNG, JPG, max 5MB).
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <form onSubmit={handleUploadReport} className="space-y-3">
                  <Input
                    placeholder="Report Title (e.g. Complete Blood Count)"
                    value={repTitle}
                    onChange={(e) => setRepTitle(e.target.value)}
                  />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Select value={repCat} onValueChange={setRepCat}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Lab Report">Lab Report</SelectItem>
                        <SelectItem value="Imaging / Scan">Imaging / Scan</SelectItem>
                        <SelectItem value="Prescription">Previous Rx</SelectItem>
                        <SelectItem value="Discharge Summary">Discharge Summary</SelectItem>
                      </SelectContent>
                    </Select>
                    <Input
                      type="file"
                      accept=".pdf,image/png,image/jpeg,image/webp"
                      onChange={(e) => setRepFile(e.target.files?.[0] || null)}
                    />
                  </div>
                  <Button type="submit" disabled={uploadingReport} size="sm">
                    {uploadingReport ? "Uploading..." : "Upload Report"}
                  </Button>
                </form>

                <div className="space-y-2 border-t border-slate-100 pt-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Uploaded Files ({data?.reports.length ?? 0})
                  </p>
                  {(data?.reports || []).map((rep) => (
                    <div
                      key={rep._id}
                      className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-900">
                          {rep.title}
                        </p>
                        <p className="text-slate-500">
                          {rep.category} · {formatDate(rep.uploadedAt)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Button size="sm" variant="outline" asChild>
                          <a
                            href={rep.fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            View
                          </a>
                        </Button>
                        <button
                          type="button"
                          aria-label="Delete report"
                          onClick={() => handleDeleteReport(rep._id)}
                          className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Completed Consultations & Prescriptions */}
          <Card>
            <CardHeader>
              <CardTitle>Consultations & Prescriptions Timeline</CardTitle>
              <CardDescription>
                Completed consultations and digital prescriptions from Swasthya Kavach doctors.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {completedVisits.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  No completed medical consultations yet.
                </p>
              ) : (
                <div className="space-y-4">
                  {completedVisits.map((visit) => (
                    <div
                      key={visit._id}
                      className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-heading font-semibold text-slate-900">
                            {visit.doctorName} ({visit.specialization})
                          </p>
                          <p className="text-xs text-slate-500">
                            {visit.hospitalName}, {visit.hospitalCity} · {visit.date}
                          </p>
                        </div>
                        <StatusBadge status={visit.consultationType} />
                      </div>
                      <p className="text-sm text-slate-700">
                        <strong>Reason:</strong> {visit.reason}
                      </p>
                      {visit.prescription && (
                        <PrescriptionViewer
                          prescription={visit.prescription}
                          doctorName={visit.doctorName}
                          hospitalName={visit.hospitalName}
                          date={visit.date}
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === "profile" && (
        <Card className="max-w-2xl">
          <CardHeader>
            <CardTitle>My Medical & Contact Profile</CardTitle>
            <CardDescription>
              Doctors with whom you have an appointment can see these details to provide safer care.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="up-name">Full Name</Label>
                  <Input
                    id="up-name"
                    required
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="up-email">Email</Label>
                  <Input id="up-email" value={data?.profile.email || ""} disabled />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="up-phone">Phone Number</Label>
                  <Input
                    id="up-phone"
                    required
                    value={profilePhone}
                    onChange={(e) => setProfilePhone(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="up-bg">Blood Group</Label>
                  <Input
                    id="up-bg"
                    placeholder="e.g. O+"
                    value={bloodGroup}
                    onChange={(e) => setBloodGroup(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Gender</Label>
                  <Select value={profileGender} onValueChange={setProfileGender}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Male">Male</SelectItem>
                      <SelectItem value="Female">Female</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                      <SelectItem value="Prefer not to say">Prefer not to say</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="up-dob">Date of Birth</Label>
                  <Input
                    id="up-dob"
                    type="date"
                    value={profileDob}
                    onChange={(e) => setProfileDob(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="up-allergy">Known Allergies</Label>
                <Input
                  id="up-allergy"
                  placeholder="e.g. Penicillin, Peanuts (or None)"
                  value={allergies}
                  onChange={(e) => setAllergies(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="up-chronic">Chronic Conditions</Label>
                <Input
                  id="up-chronic"
                  placeholder="e.g. Hypertension, Type 2 Diabetes (or None)"
                  value={chronicConditions}
                  onChange={(e) => setChronicConditions(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={savingProfile}>
                {savingProfile ? "Saving..." : "Save Profile"}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {activeTab === "settings" && <ChangePasswordCard />}

      {PLACEHOLDER_MODULES[activeTab] && (
        <Card className="max-w-2xl border-sky-100 bg-gradient-to-br from-sky-50/60 to-white">
          <CardContent className="p-8 space-y-3">
            <Badge variant="warning">Coming Soon — Phase 2</Badge>
            <h2 className="font-heading text-2xl font-bold text-slate-900">
              {PLACEHOLDER_MODULES[activeTab].title}
            </h2>
            <p className="text-slate-600 leading-relaxed">
              {PLACEHOLDER_MODULES[activeTab].desc}
            </p>
            <Button variant="outline" onClick={() => setActiveTab("find-doctors")}>
              Browse Active Doctors Instead
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Book Appointment Modal */}
      <Dialog open={Boolean(bookingDoc)} onOpenChange={(o) => !o && setBookingDoc(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Book Appointment with {bookingDoc?.name}</DialogTitle>
            <DialogDescription>
              {bookingDoc?.specialization} · {bookingDoc?.hospital.name}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleBookAppointment} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="book-date">Preferred Date</Label>
                <Input
                  id="book-date"
                  type="date"
                  required
                  min={new Date().toISOString().split("T")[0]}
                  value={bookDate}
                  onChange={(e) => setBookDate(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Time Slot</Label>
                <Select value={bookSlot} onValueChange={setBookSlot}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SLOTS.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Consultation Type</Label>
              <Select
                value={bookType}
                onValueChange={(v) =>
                  setBookType(v as "in-person" | "video" | "audio")
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="video">Video Teleconsultation</SelectItem>
                  <SelectItem value="audio">Audio Teleconsultation</SelectItem>
                  <SelectItem value="in-person">In-Person Hospital Visit</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="book-reason">Reason for Visit</Label>
              <Textarea
                id="book-reason"
                required
                minLength={4}
                placeholder="Describe symptoms or checkup purpose..."
                value={bookReason}
                onChange={(e) => setBookReason(e.target.value)}
              />
            </div>

            <p className="rounded-xl bg-sky-50 px-3 py-2 text-xs text-sky-900">
              Note: Your history is visible to your doctor for this appointment.
            </p>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setBookingDoc(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={bookingSubmitting}>
                {bookingSubmitting ? "Booking..." : "Confirm Booking"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* View Prescription Modal */}
      <Dialog open={Boolean(viewRxApt)} onOpenChange={(o) => !o && setViewRxApt(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Consultation Prescription</DialogTitle>
            <DialogDescription>
              {viewRxApt?.doctorName} · {viewRxApt?.date}
            </DialogDescription>
          </DialogHeader>
          {viewRxApt?.prescription && (
            <PrescriptionViewer
              prescription={viewRxApt.prescription}
              doctorName={viewRxApt.doctorName}
              hospitalName={viewRxApt.hospitalName}
              date={viewRxApt.date}
            />
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(cancelId)}
        onOpenChange={(o) => !o && setCancelId(null)}
        title="Cancel Appointment?"
        description="Are you sure you want to cancel this appointment? You can book another slot anytime."
        confirmLabel="Yes, Cancel"
        loading={cancelling}
        onConfirm={handleCancelAppointment}
      />
    </DashboardShell>
  );
}
