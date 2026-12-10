"use client";

import * as React from "react";
import Link from "next/link";
import {
  Building2,
  CalendarCheck,
  CalendarClock,
  Check,
  ClipboardList,
  Clock,
  Copy,
  ExternalLink,
  FilePlus2,
  LayoutDashboard,
  Mail,
  Phone,
  Settings,
  Stethoscope,
  User as UserIcon,
  Users,
  Video,
  X,
} from "lucide-react";
import {
  DashboardShell,
  type DashboardNavItem,
} from "@/components/dashboard/dashboard-shell";
import { StatCard } from "@/components/dashboard/stat-card";
import { ChangePasswordCard } from "@/components/dashboard/change-password-card";
import { DataTable } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { PatientHistoryPanel } from "@/components/consultation/patient-history-panel";
import { PrescriptionForm } from "@/components/consultation/prescription-form";
import { isWithinCallWindow } from "@/lib/call-window";
import { formatCurrency, cn } from "@/lib/utils";

interface DoctorAppointment {
  _id: string;
  patientId: string;
  patientName: string;
  patientEmail: string;
  patientPhone: string;
  date: string;
  slot: string;
  reason: string;
  status: string;
  consultationType: "in-person" | "video" | "audio";
  meetingLink?: string;
  rejectReason?: string;
  callStatus?: string;
  callDuration?: number;
  hasPrescription?: boolean;
  notes: string;
}

interface DoctorPatient {
  id: string;
  name: string;
  email: string;
  phone: string;
  gender: string;
  visits: number;
  lastVisit: string;
}

interface DoctorOverview {
  mustChangePassword: boolean;
  profile: {
    id: string;
    name: string;
    email: string;
    phone: string;
    specialization: string;
    qualification: string;
    experience: number;
    licenseNo: string;
    fee: number;
    availability: {
      days: string[];
      startTime: string;
      endTime: string;
    };
    hospital: {
      name: string;
      city: string;
      state: string;
      address: string;
      phone: string;
    };
  };
  stats: {
    totalAppointments: number;
    pendingCount: number;
    confirmedCount: number;
    completedCount: number;
    patientsCount: number;
  };
  appointments: DoctorAppointment[];
  patients: DoctorPatient[];
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function DoctorDashboardPage() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = React.useState("overview");
  const scheduleHydratedRef = React.useRef(false);

  const { data, loading, mutate } = useLiveQuery<DoctorOverview>(
    async () => {
      const res = await fetch("/api/dashboard/doctor/overview", {
        cache: "no-store",
      });
      if (!res.ok) throw new Error("Failed to load doctor dashboard");
      return res.json();
    },
    { refreshInterval: 5000 }
  );

  // Schedule & profile state
  const [days, setDays] = React.useState<string[]>([]);
  const [startTime, setStartTime] = React.useState("09:00");
  const [endTime, setEndTime] = React.useState("17:00");
  const [fee, setFee] = React.useState(500);
  const [qualification, setQualification] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [savingSchedule, setSavingSchedule] = React.useState(false);

  // Dialog states
  const [acceptTarget, setAcceptTarget] = React.useState<DoctorAppointment | null>(null);
  const [acceptType, setAcceptType] = React.useState<"in-person" | "video" | "audio">("video");
  const [acceptMeetLink, setAcceptMeetLink] = React.useState("");
  const [meetModalTarget, setMeetModalTarget] = React.useState<DoctorAppointment | null>(null);
  const [meetModalUrl, setMeetModalUrl] = React.useState("");
  const [rejectTarget, setRejectTarget] = React.useState<DoctorAppointment | null>(null);
  const [rejectReason, setRejectReason] = React.useState("");
  const [rxTarget, setRxTarget] = React.useState<DoctorAppointment | null>(null);
  const [historyTarget, setHistoryTarget] = React.useState<{
    patientId: string;
    patientName: string;
    appointmentId?: string;
  } | null>(null);
  const [updatingStatus, setUpdatingStatus] = React.useState(false);
  const [startingCallId, setStartingCallId] = React.useState<string | null>(null);

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get("tab");
    if (tab) setActiveTab(tab);
  }, []);

  React.useEffect(() => {
    if (!data || scheduleHydratedRef.current) return;
    scheduleHydratedRef.current = true;
    setDays(data.profile.availability.days || []);
    setStartTime(data.profile.availability.startTime || "09:00");
    setEndTime(data.profile.availability.endTime || "17:00");
    setFee(data.profile.fee ?? 500);
    setQualification(data.profile.qualification || "");
    setPhone(data.profile.phone || "");
  }, [data]);

  const navItems: DashboardNavItem[] = [
    { id: "overview", label: "Overview", icon: <LayoutDashboard className="h-4 w-4" /> },
    {
      id: "appointments",
      label: "Appointments",
      icon: <CalendarCheck className="h-4 w-4" />,
      badge: data?.stats.pendingCount ? `${data.stats.pendingCount} new` : undefined,
    },
    { id: "patients", label: "My Patients", icon: <Users className="h-4 w-4" /> },
    { id: "schedule", label: "Availability", icon: <CalendarClock className="h-4 w-4" /> },
    { id: "profile", label: "Profile", icon: <UserIcon className="h-4 w-4" /> },
    { id: "settings", label: "Settings", icon: <Settings className="h-4 w-4" /> },
  ];

  async function updateAppointmentStatus(
    id: string,
    payload: {
      status: "confirmed" | "rejected" | "cancelled" | "completed";
      consultationType?: "in-person" | "video" | "audio";
      meetingLink?: string;
      rejectReason?: string;
      notes?: string;
    }
  ) {
    setUpdatingStatus(true);
    try {
      const res = await fetch(`/api/dashboard/doctor/appointments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Action failed", description: json.error, variant: "error" });
        return;
      }
      toast({
        title: json.message,
        description: json.emailSent
          ? "Google Meet invitation emailed to patient."
          : undefined,
        variant: "success",
      });
      setAcceptTarget(null);
      setAcceptMeetLink("");
      setRejectTarget(null);
      setRejectReason("");
      await mutate();
    } finally {
      setUpdatingStatus(false);
    }
  }

  async function sendGoogleMeetInviteAndJoin(
    apt: DoctorAppointment,
    explicitUrl?: string
  ) {
    setStartingCallId(apt._id);
    try {
      const res = await fetch(`/api/consultation/${apt._id}/invite`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          meetingLink: explicitUrl?.trim() || apt.meetingLink || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({
          title: "Google Meet link required",
          description: json.error || "Please create & paste a Google Meet link.",
          variant: "error",
        });
        return;
      }
      setMeetModalTarget(null);
      setMeetModalUrl("");
      toast({
        title: json.emailSent
          ? "Google Meet invite emailed to patient!"
          : "Google Meet link saved & patient notified",
        description: "Opening Google Meet now...",
        variant: "success",
      });
      await mutate();
      if (json.meetingLink) {
        const opened = window.open(
          json.meetingLink,
          "_blank",
          "noopener,noreferrer"
        );
        if (!opened) {
          window.location.assign(json.meetingLink);
        }
      }
    } finally {
      setStartingCallId(null);
    }
  }

  function handleStartCallClick(apt: DoctorAppointment) {
    if (apt.meetingLink && /^https?:\/\/.+/i.test(apt.meetingLink)) {
      sendGoogleMeetInviteAndJoin(apt, apt.meetingLink);
      return;
    }
    setMeetModalTarget(apt);
    setMeetModalUrl("");
  }

  async function handleCopyMeetLink(apt: DoctorAppointment) {
    const link =
      apt.meetingLink || `${window.location.origin}/consultation/${apt._id}`;
    try {
      await navigator.clipboard.writeText(link);
      toast({ title: "Link copied", description: link, variant: "success" });
    } catch {
      toast({ title: "Copy failed", description: link, variant: "error" });
    }
  }

  async function handleSaveSchedule(e: React.FormEvent) {
    e.preventDefault();
    if (days.length === 0) {
      toast({ title: "Select at least one day", variant: "error" });
      return;
    }
    setSavingSchedule(true);
    try {
      const res = await fetch("/api/dashboard/doctor/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone,
          qualification,
          fee,
          availability: { days, startTime, endTime },
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Save failed", description: json.error, variant: "error" });
        return;
      }
      toast({ title: "Schedule & profile saved", variant: "success" });
      await mutate();
    } finally {
      setSavingSchedule(false);
    }
  }

  const toggleDay = (d: string) => {
    setDays((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]
    );
  };

  if (!loading && data?.mustChangePassword) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-sky-50 via-white to-teal-50/70 flex items-center justify-center p-4">
        <ChangePasswordCard forced onSuccess={mutate} />
      </div>
    );
  }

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
      role="doctor"
      userName={data?.profile.name || "Doctor"}
      userEmail={data?.profile.email || ""}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Pending Requests"
              value={data?.stats.pendingCount ?? 0}
              subtitle="Awaiting review"
              icon={<Clock className="h-6 w-6" />}
              accent="amber"
            />
            <StatCard
              title="Confirmed Visits"
              value={data?.stats.confirmedCount ?? 0}
              subtitle="Upcoming schedule"
              icon={<CalendarCheck className="h-6 w-6" />}
              accent="sky"
            />
            <StatCard
              title="Completed"
              value={data?.stats.completedCount ?? 0}
              subtitle="Total treated"
              icon={<Stethoscope className="h-6 w-6" />}
              accent="emerald"
            />
            <StatCard
              title="My Patients"
              value={data?.stats.patientsCount ?? 0}
              subtitle="Unique patients"
              icon={<Users className="h-6 w-6" />}
              accent="teal"
            />
          </div>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Live Appointment Queue</CardTitle>
                <CardDescription>
                  Updates automatically when patients book or cancel visits.
                </CardDescription>
              </div>
              <Button size="sm" onClick={() => setActiveTab("appointments")}>
                Manage All
              </Button>
            </CardHeader>
            <CardContent>
              <DataTable
                caption="Recent doctor appointments"
                data={(data?.appointments || []).slice(0, 5)}
                loading={loading}
                rowKey={(r) => r._id}
                emptyMessage="No appointments scheduled yet."
                columns={[
                  { key: "patient", header: "Patient", render: (r) => <span className="font-semibold text-slate-900">{r.patientName}</span> },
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
                  { key: "date", header: "Date & Slot", render: (r) => `${r.date} · ${r.slot}` },
                  { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
                ]}
              />
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === "appointments" && (
        <Card>
          <CardHeader>
            <CardTitle>Appointments Queue & Teleconsultation</CardTitle>
            <CardDescription>
              Accept or decline requests, review patient history, launch video/audio calls, and write prescriptions.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DataTable
              caption="Doctor appointments"
              data={data?.appointments || []}
              loading={loading}
              rowKey={(r) => r._id}
              searchPlaceholder="Search patient name, date, status..."
              searchFilter={(r, q) =>
                `${r.patientName} ${r.date} ${r.status} ${r.consultationType} ${r.reason}`
                  .toLowerCase()
                  .includes(q)
              }
              columns={[
                {
                  key: "patient",
                  header: "Patient",
                  render: (r) => (
                    <div>
                      <p className="font-semibold text-slate-900">{r.patientName}</p>
                      <p className="text-xs text-slate-500">{r.patientPhone}</p>
                    </div>
                  ),
                },
                {
                  key: "type",
                  header: "Type & Time",
                  render: (r) => (
                    <div className="space-y-1">
                      <span className="inline-flex items-center gap-1.5">
                        {typeIcon(r.consultationType)}
                        <StatusBadge status={r.consultationType} />
                      </span>
                      <p className="text-xs text-slate-600">
                        {r.date} · {r.slot}
                      </p>
                    </div>
                  ),
                },
                {
                  key: "status",
                  header: "Status & Call Log",
                  render: (r) => (
                    <div className="space-y-1">
                      <StatusBadge status={r.status} />
                      {r.callStatus && r.callStatus !== "idle" && (
                        <div className="flex items-center gap-1 text-[11px] text-slate-500">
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
                  render: (r) => {
                    const win = isWithinCallWindow(r.date, r.slot);
                    const isTele =
                      r.consultationType === "video" ||
                      r.consultationType === "audio";
                    return (
                      <div className="flex flex-wrap gap-1.5">
                        {r.patientId && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              setHistoryTarget({
                                patientId: r.patientId,
                                patientName: r.patientName,
                                appointmentId: r._id,
                              })
                            }
                          >
                            <ClipboardList className="h-3.5 w-3.5" />
                            History
                          </Button>
                        )}
                        {r.status === "pending" && (
                          <>
                            <Button
                              size="sm"
                              variant="teal"
                              onClick={() => {
                                setAcceptTarget(r);
                                setAcceptType(r.consultationType || "video");
                                setAcceptMeetLink(r.meetingLink || "");
                              }}
                            >
                              <Check className="h-3.5 w-3.5" />
                              Accept
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => setRejectTarget(r)}
                            >
                              <X className="h-3.5 w-3.5" />
                              Reject
                            </Button>
                          </>
                        )}
                        {r.status === "confirmed" && isTele && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span title={win.allowed ? "Create/Email Google Meet & join" : win.reason}>
                              <Button
                                size="sm"
                                variant={win.allowed ? "default" : "secondary"}
                                disabled={!win.allowed || startingCallId === r._id}
                                onClick={() => handleStartCallClick(r)}
                              >
                                {r.consultationType === "video" ? (
                                  <Video className="h-3.5 w-3.5" />
                                ) : (
                                  <Phone className="h-3.5 w-3.5" />
                                )}
                                {startingCallId === r._id
                                  ? "Sending..."
                                  : r.meetingLink
                                  ? "Join Google Meet"
                                  : r.consultationType === "video"
                                  ? "Start Video Call"
                                  : "Start Audio Call"}
                              </Button>
                            </span>
                            {r.meetingLink && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleCopyMeetLink(r)}
                                title="Copy Google Meet link"
                              >
                                <Copy className="h-3.5 w-3.5" />
                                Copy Meet
                              </Button>
                            )}
                            <Button size="sm" variant="outline" asChild>
                              <Link href={`/consultation/${r._id}`}>Room / Chat</Link>
                            </Button>
                          </div>
                        )}
                        {(r.status === "confirmed" || r.status === "completed") && (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => setRxTarget(r)}
                          >
                            <FilePlus2 className="h-3.5 w-3.5" />
                            {r.hasPrescription ? "Edit Rx" : "Complete / Rx"}
                          </Button>
                        )}
                      </div>
                    );
                  },
                },
              ]}
            />
          </CardContent>
        </Card>
      )}

      {activeTab === "patients" && (
        <Card>
          <CardHeader>
            <CardTitle>My Patients</CardTitle>
            <CardDescription>
              Access full medical history only for patients with a qualifying appointment.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DataTable
              caption="Doctor patients list"
              data={data?.patients || []}
              loading={loading}
              rowKey={(r) => r.id}
              searchPlaceholder="Search patient..."
              searchFilter={(r, q) =>
                `${r.name} ${r.email} ${r.phone}`.toLowerCase().includes(q)
              }
              columns={[
                { key: "name", header: "Name", render: (r) => <span className="font-semibold text-slate-900">{r.name}</span> },
                { key: "phone", header: "Phone", render: (r) => r.phone },
                { key: "gender", header: "Gender", render: (r) => r.gender },
                { key: "visits", header: "Visits", render: (r) => r.visits },
                { key: "last", header: "Last Scheduled", render: (r) => r.lastVisit },
                {
                  key: "history",
                  header: "History",
                  render: (r) => (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setHistoryTarget({ patientId: r.id, patientName: r.name })
                      }
                    >
                      <ClipboardList className="h-3.5 w-3.5" />
                      View History
                    </Button>
                  ),
                },
              ]}
            />
          </CardContent>
        </Card>
      )}

      {activeTab === "schedule" && (
        <Card className="max-w-xl">
          <CardHeader>
            <CardTitle>Availability & Consultation Fee</CardTitle>
            <CardDescription>
              Configure your weekly clinic days and hours shown to patients.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveSchedule} className="space-y-5">
              <div className="space-y-2">
                <Label>Available Days</Label>
                <div className="flex flex-wrap gap-2">
                  {WEEKDAYS.map((d) => {
                    const selected = days.includes(d);
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => toggleDay(d)}
                        aria-pressed={selected}
                        className={cn(
                          "min-h-[40px] rounded-xl px-3.5 text-sm font-medium border transition-colors",
                          selected
                            ? "bg-sky-600 text-white border-sky-600"
                            : "bg-white text-slate-700 border-slate-200 hover:bg-sky-50"
                        )}
                      >
                        {d}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="doc-start">Start Time</Label>
                  <Input
                    id="doc-start"
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="doc-end">End Time</Label>
                  <Input
                    id="doc-end"
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="doc-fee">Consultation Fee (INR)</Label>
                <Input
                  id="doc-fee"
                  type="number"
                  min={0}
                  value={fee}
                  onChange={(e) => setFee(Number(e.target.value))}
                />
              </div>

              <Button type="submit" disabled={savingSchedule}>
                {savingSchedule ? "Saving..." : "Save Availability"}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {activeTab === "profile" && data && (
        <Card className="max-w-xl">
          <CardHeader>
            <CardTitle>Doctor Profile</CardTitle>
            <CardDescription>
              Affiliated with {data.profile.hospital?.name} ({data.profile.hospital?.city})
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveSchedule} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 text-sm">
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-xs text-slate-500">Specialization</p>
                  <p className="font-semibold text-slate-900">{data.profile.specialization}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-xs text-slate-500">Medical License No.</p>
                  <p className="font-semibold text-slate-900">{data.profile.licenseNo}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-xs text-slate-500">Experience</p>
                  <p className="font-semibold text-slate-900">{data.profile.experience} years</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-xs text-slate-500">Consultation Fee</p>
                  <p className="font-semibold text-slate-900">{formatCurrency(data.profile.fee)}</p>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="dp-qual">Qualification</Label>
                <Input
                  id="dp-qual"
                  value={qualification}
                  onChange={(e) => setQualification(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="dp-phone">Phone Number</Label>
                <Input
                  id="dp-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={savingSchedule}>
                {savingSchedule ? "Saving..." : "Update Profile"}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {activeTab === "settings" && <ChangePasswordCard />}

      {/* Accept & Confirm Consultation Mode Modal */}
      <Dialog open={Boolean(acceptTarget)} onOpenChange={(o) => !o && setAcceptTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Appointment</DialogTitle>
            <DialogDescription>
              {acceptTarget?.patientName} · {acceptTarget?.date} ({acceptTarget?.slot})
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Consultation Mode</Label>
              <Select
                value={acceptType}
                onValueChange={(v) =>
                  setAcceptType(v as "in-person" | "video" | "audio")
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="video">Video Call (Google Meet)</SelectItem>
                  <SelectItem value="audio">Audio Call (Google Meet)</SelectItem>
                  <SelectItem value="in-person">In-Person Visit</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {acceptType !== "in-person" && (
              <div className="space-y-2 rounded-xl border border-sky-100 bg-sky-50/50 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label htmlFor="accept-meet-link">
                    Google Meet Link (Optional now)
                  </Label>
                  <a
                    href={`https://meet.google.com/new${
                      data?.profile.email
                        ? `?authuser=${encodeURIComponent(data.profile.email)}`
                        : ""
                    }`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:underline"
                  >
                    <ExternalLink className="h-3 w-3" />
                    Create on Google Meet
                  </a>
                </div>
                <Input
                  id="accept-meet-link"
                  value={acceptMeetLink}
                  onChange={(e) => setAcceptMeetLink(e.target.value)}
                  placeholder="https://meet.google.com/xxx-yyyy-zzz"
                />
                <p className="text-[11px] text-slate-500">
                  Paste now to email the patient immediately, or leave blank and create when you click Start Video/Audio Call.
                </p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAcceptTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="teal"
              disabled={updatingStatus || !acceptTarget}
              onClick={() =>
                acceptTarget &&
                updateAppointmentStatus(acceptTarget._id, {
                  status: "confirmed",
                  consultationType: acceptType,
                  meetingLink:
                    acceptType !== "in-person" && acceptMeetLink.trim()
                      ? acceptMeetLink.trim()
                      : undefined,
                })
              }
            >
              {updatingStatus ? "Confirming..." : "Confirm Appointment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Start Google Meet Call Modal (Create with Doctor's Email + Email Patient + Join) */}
      <Dialog
        open={Boolean(meetModalTarget)}
        onOpenChange={(o) => {
          if (!o) {
            setMeetModalTarget(null);
            setMeetModalUrl("");
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Start Google Meet Consultation</DialogTitle>
            <DialogDescription>
              Create a Google Meet link with your registered account ({data?.profile.email}) and email it to {meetModalTarget?.patientName} ({meetModalTarget?.patientEmail}).
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="rounded-xl border border-sky-100 bg-sky-50/60 p-4 space-y-2.5">
              <p className="text-xs font-semibold text-slate-700">
                Step 1: Open Google Meet with your email ({data?.profile.email})
              </p>
              <Button variant="teal" size="sm" asChild className="w-full sm:w-auto">
                <a
                  href={`https://meet.google.com/new${
                    data?.profile.email
                      ? `?authuser=${encodeURIComponent(data.profile.email)}`
                      : ""
                  }`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Create Google Meet Link Now
                </a>
              </Button>
            </div>

            <div className="space-y-2">
              <Label htmlFor="modal-meet-url">
                Step 2: Paste the Google Meet Link Here *
              </Label>
              <Input
                id="modal-meet-url"
                value={meetModalUrl}
                onChange={(e) => setMeetModalUrl(e.target.value)}
                placeholder="https://meet.google.com/xxx-yyyy-zzz"
              />
              <p className="text-[11px] text-slate-500">
                Clicking below emails this Google Meet invitation to {meetModalTarget?.patientEmail} and opens Google Meet for you.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setMeetModalTarget(null);
                setMeetModalUrl("");
              }}
            >
              Cancel
            </Button>
            <Button
              variant="teal"
              disabled={
                !meetModalTarget ||
                startingCallId === meetModalTarget?._id ||
                !/^https?:\/\/.+/i.test(meetModalUrl.trim())
              }
              onClick={() =>
                meetModalTarget &&
                sendGoogleMeetInviteAndJoin(meetModalTarget, meetModalUrl)
              }
            >
              <Mail className="h-4 w-4" />
              {startingCallId === meetModalTarget?._id
                ? "Sending Invite..."
                : "Email Patient & Join Meet"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject with Reason Modal */}
      <Dialog open={Boolean(rejectTarget)} onOpenChange={(o) => !o && setRejectTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Decline Appointment Request</DialogTitle>
            <DialogDescription>
              Provide a clear reason for {rejectTarget?.patientName}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="rej-reason">Reason for Rejection *</Label>
            <Textarea
              id="rej-reason"
              required
              placeholder="e.g., Unavailable during this slot; please reschedule to afternoon."
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={updatingStatus || !rejectReason.trim() || !rejectTarget}
              onClick={() =>
                rejectTarget &&
                updateAppointmentStatus(rejectTarget._id, {
                  status: "rejected",
                  rejectReason,
                })
              }
            >
              {updatingStatus ? "Declining..." : "Reject Appointment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Write Prescription / Complete Modal */}
      <Dialog open={Boolean(rxTarget)} onOpenChange={(o) => !o && setRxTarget(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Consultation Prescription</DialogTitle>
            <DialogDescription>
              Saving will send this prescription to {rxTarget?.patientName}.
            </DialogDescription>
          </DialogHeader>
          {rxTarget && (
            <PrescriptionForm
              appointmentId={rxTarget._id}
              patientName={rxTarget.patientName}
              onSaved={() => {
                setRxTarget(null);
                mutate();
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Patient History Drawer / Modal */}
      <Dialog open={Boolean(historyTarget)} onOpenChange={(o) => !o && setHistoryTarget(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Patient Medical History — {historyTarget?.patientName}</DialogTitle>
            <DialogDescription>
              Authorized clinical view (logged for patient privacy audit).
            </DialogDescription>
          </DialogHeader>
          {historyTarget && (
            <PatientHistoryPanel
              patientId={historyTarget.patientId}
              appointmentId={historyTarget.appointmentId}
            />
          )}
        </DialogContent>
      </Dialog>
    </DashboardShell>
  );
}
