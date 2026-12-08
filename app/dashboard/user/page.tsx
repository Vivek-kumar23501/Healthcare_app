"use client";

import * as React from "react";
import {
  Ambulance,
  Baby,
  Bot,
  CalendarCheck,
  CalendarClock,
  ClipboardList,
  Clock,
  FileText,
  LayoutDashboard,
  Microscope,
  Pill,
  Search,
  Settings,
  Stethoscope,
  User as UserIcon,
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
import { formatCurrency } from "@/lib/utils";
import type { PublicDoctor } from "@/components/public/doctors-directory";

interface UserAppointment {
  _id: string;
  date: string;
  slot: string;
  reason: string;
  status: string;
  notes: string;
  doctorName: string;
  specialization: string;
  fee: number;
  hospitalName: string;
  hospitalCity: string;
}

interface UserOverviewData {
  profile: {
    id: string;
    name: string;
    email: string;
    phone: string;
    gender: string;
    dob: string;
  };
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
  const [loading, setLoading] = React.useState(true);
  const [data, setData] = React.useState<UserOverviewData | null>(null);
  const [doctors, setDoctors] = React.useState<PublicDoctor[]>([]);
  const [docSearch, setDocSearch] = React.useState("");
  const [docSpec, setDocSpec] = React.useState("all");

  // Profile form state
  const [profileName, setProfileName] = React.useState("");
  const [profilePhone, setProfilePhone] = React.useState("");
  const [profileGender, setProfileGender] = React.useState("Male");
  const [profileDob, setProfileDob] = React.useState("");
  const [savingProfile, setSavingProfile] = React.useState(false);

  // Booking dialog state
  const [bookingDoc, setBookingDoc] = React.useState<PublicDoctor | null>(null);
  const [bookDate, setBookDate] = React.useState("");
  const [bookSlot, setBookSlot] = React.useState(SLOTS[0]);
  const [bookReason, setBookReason] = React.useState("");
  const [bookingSubmitting, setBookingSubmitting] = React.useState(false);

  // Cancel confirm dialog
  const [cancelId, setCancelId] = React.useState<string | null>(null);
  const [cancelling, setCancelling] = React.useState(false);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, docRes] = await Promise.all([
        fetch("/api/dashboard/user/overview"),
        fetch("/api/public/doctors"),
      ]);
      if (ovRes.ok) {
        const ov: UserOverviewData = await ovRes.json();
        setData(ov);
        setProfileName(ov.profile.name);
        setProfilePhone(ov.profile.phone);
        setProfileGender(ov.profile.gender || "Male");
        setProfileDob(ov.profile.dob || "");
      }
      if (docRes.ok) {
        const dj = await docRes.json();
        setDoctors(dj.doctors || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadData();
    const params = new URLSearchParams(window.location.search);
    const tab = params.get("tab");
    if (tab) setActiveTab(tab);
  }, [loadData]);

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
        description: "Sent to the doctor for confirmation.",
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

  const upcomingNotifications = (data?.appointments || [])
    .filter((a) => a.status === "confirmed" || a.status === "pending")
    .slice(0, 3)
    .map((a) => ({
      id: a._id,
      text: `${a.doctorName} on ${a.date} (${a.slot}) — ${a.status}`,
    }));

  return (
    <DashboardShell
      role="user"
      userName={data?.profile.name || "Patient"}
      userEmail={data?.profile.email || ""}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      notifications={upcomingNotifications}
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
              title="Health Reports"
              value={completedVisits.length}
              subtitle="Visit summaries"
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
                  Track your upcoming consultations and status updates.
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
                  { key: "spec", header: "Specialty", render: (r) => r.specialization },
                  { key: "hosp", header: "Hospital", render: (r) => `${r.hospitalName} (${r.hospitalCity})` },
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
                      setBookDate(new Date(Date.now() + 86400000).toISOString().split("T")[0]);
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
            <CardTitle>My Appointments</CardTitle>
            <CardDescription>
              Search and manage your booked consultations.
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
                `${r.doctorName} ${r.hospitalName} ${r.specialization} ${r.status}`
                  .toLowerCase()
                  .includes(q)
              }
              columns={[
                { key: "doctor", header: "Doctor", render: (r) => <span className="font-semibold text-slate-900">{r.doctorName}</span> },
                { key: "hospital", header: "Hospital", render: (r) => `${r.hospitalName} (${r.hospitalCity})` },
                { key: "date", header: "Date & Slot", render: (r) => `${r.date} · ${r.slot}` },
                { key: "reason", header: "Reason", render: (r) => <span className="line-clamp-1 max-w-[200px]">{r.reason}</span> },
                { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
                {
                  key: "actions",
                  header: "Actions",
                  render: (r) =>
                    r.status === "pending" || r.status === "confirmed" ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setCancelId(r._id)}
                      >
                        Cancel
                      </Button>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    ),
                },
              ]}
            />
          </CardContent>
        </Card>
      )}

      {activeTab === "history" && (
        <Card>
          <CardHeader>
            <CardTitle>Medical History</CardTitle>
            <CardDescription>
              Completed consultations and physician notes recorded on Swasthya Kavach.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {completedVisits.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500">
                No completed medical consultations yet.
              </p>
            ) : (
              <div className="space-y-3">
                {completedVisits.map((visit) => (
                  <div
                    key={visit._id}
                    className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-heading font-semibold text-slate-900">
                        {visit.doctorName} ({visit.specialization})
                      </p>
                      <Badge variant="success">{visit.date}</Badge>
                    </div>
                    <p className="text-xs text-slate-500">
                      {visit.hospitalName}, {visit.hospitalCity}
                    </p>
                    <p className="text-sm text-slate-700">
                      <strong>Reason:</strong> {visit.reason}
                    </p>
                    {visit.notes && (
                      <p className="text-sm text-teal-800 bg-teal-50 rounded-lg px-3 py-2">
                        <strong>Doctor Notes:</strong> {visit.notes}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {activeTab === "profile" && (
        <Card className="max-w-xl">
          <CardHeader>
            <CardTitle>My Profile</CardTitle>
            <CardDescription>Keep your patient contact details up to date.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProfile} className="space-y-4">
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
              <div className="grid gap-4 sm:grid-cols-2">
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
