"use client";

import * as React from "react";
import {
  CalendarCheck,
  CalendarClock,
  Check,
  Clock,
  LayoutDashboard,
  Settings,
  Stethoscope,
  User as UserIcon,
  Users,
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
import { useToast } from "@/components/ui/toast";
import { formatCurrency, cn } from "@/lib/utils";

interface DoctorAppointment {
  _id: string;
  patientName: string;
  patientEmail: string;
  patientPhone: string;
  date: string;
  slot: string;
  reason: string;
  status: string;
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
  const [loading, setLoading] = React.useState(true);
  const [data, setData] = React.useState<DoctorOverview | null>(null);

  // Schedule & profile state
  const [days, setDays] = React.useState<string[]>([]);
  const [startTime, setStartTime] = React.useState("09:00");
  const [endTime, setEndTime] = React.useState("17:00");
  const [fee, setFee] = React.useState(500);
  const [qualification, setQualification] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [savingSchedule, setSavingSchedule] = React.useState(false);

  // Complete appointment with notes dialog
  const [completingApt, setCompletingApt] = React.useState<DoctorAppointment | null>(null);
  const [visitNotes, setVisitNotes] = React.useState("");
  const [updatingStatus, setUpdatingStatus] = React.useState(false);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/dashboard/doctor/overview");
      if (res.ok) {
        const json: DoctorOverview = await res.json();
        setData(json);
        setDays(json.profile.availability.days || []);
        setStartTime(json.profile.availability.startTime || "09:00");
        setEndTime(json.profile.availability.endTime || "17:00");
        setFee(json.profile.fee ?? 500);
        setQualification(json.profile.qualification || "");
        setPhone(json.profile.phone || "");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  const navItems: DashboardNavItem[] = [
    { id: "overview", label: "Overview", icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: "appointments", label: "Appointments", icon: <CalendarCheck className="h-4 w-4" /> },
    { id: "patients", label: "My Patients", icon: <Users className="h-4 w-4" /> },
    { id: "schedule", label: "Availability", icon: <CalendarClock className="h-4 w-4" /> },
    { id: "profile", label: "Profile", icon: <UserIcon className="h-4 w-4" /> },
    { id: "settings", label: "Settings", icon: <Settings className="h-4 w-4" /> },
  ];

  async function updateAppointmentStatus(
    id: string,
    status: "confirmed" | "cancelled" | "completed",
    notes?: string
  ) {
    setUpdatingStatus(true);
    try {
      const res = await fetch(`/api/dashboard/doctor/appointments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, notes }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Action failed", description: json.error, variant: "error" });
        return;
      }
      toast({ title: json.message, variant: "success" });
      setCompletingApt(null);
      setVisitNotes("");
      await loadData();
    } finally {
      setUpdatingStatus(false);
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
      await loadData();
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
        <ChangePasswordCard forced onSuccess={loadData} />
      </div>
    );
  }

  const notifications = (data?.appointments || [])
    .filter((a) => a.status === "pending")
    .slice(0, 4)
    .map((a) => ({
      id: a._id,
      text: `Pending request from ${a.patientName} (${a.date} · ${a.slot})`,
    }));

  return (
    <DashboardShell
      role="doctor"
      userName={data?.profile.name || "Doctor"}
      userEmail={data?.profile.email || ""}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      notifications={notifications}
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
            <CardHeader>
              <CardTitle>Upcoming & Pending Appointments</CardTitle>
              <CardDescription>
                Accept, reject, or mark consultations complete.
              </CardDescription>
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
                  { key: "date", header: "Date & Slot", render: (r) => `${r.date} · ${r.slot}` },
                  { key: "reason", header: "Reason", render: (r) => <span className="line-clamp-1 max-w-[220px]">{r.reason}</span> },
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
            <CardTitle>Appointments Queue</CardTitle>
            <CardDescription>
              Review incoming appointment requests and record visit notes.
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
                `${r.patientName} ${r.date} ${r.status} ${r.reason}`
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
                { key: "date", header: "Date & Slot", render: (r) => `${r.date} · ${r.slot}` },
                { key: "reason", header: "Reason", render: (r) => r.reason },
                { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
                {
                  key: "actions",
                  header: "Actions",
                  render: (r) => (
                    <div className="flex flex-wrap gap-1.5">
                      {r.status === "pending" && (
                        <>
                          <Button
                            size="sm"
                            variant="teal"
                            disabled={updatingStatus}
                            onClick={() => updateAppointmentStatus(r._id, "confirmed")}
                          >
                            <Check className="h-3.5 w-3.5" />
                            Accept
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={updatingStatus}
                            onClick={() => updateAppointmentStatus(r._id, "cancelled")}
                          >
                            <X className="h-3.5 w-3.5" />
                            Reject
                          </Button>
                        </>
                      )}
                      {r.status === "confirmed" && (
                        <Button
                          size="sm"
                          onClick={() => {
                            setCompletingApt(r);
                            setVisitNotes(r.notes || "");
                          }}
                        >
                          Complete Visit
                        </Button>
                      )}
                      {(r.status === "completed" || r.status === "cancelled") && (
                        <span className="text-xs text-slate-400">Closed</span>
                      )}
                    </div>
                  ),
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
              Patients who have booked consultations with you.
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
                { key: "email", header: "Email", render: (r) => r.email },
                { key: "phone", header: "Phone", render: (r) => r.phone },
                { key: "gender", header: "Gender", render: (r) => r.gender },
                { key: "visits", header: "Visits", render: (r) => r.visits },
                { key: "last", header: "Last Scheduled", render: (r) => r.lastVisit },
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

      <Dialog
        open={Boolean(completingApt)}
        onOpenChange={(o) => !o && setCompletingApt(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Complete Consultation</DialogTitle>
            <DialogDescription>
              Add clinical summary notes for {completingApt?.patientName}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="visit-notes">Consultation Notes (Optional)</Label>
            <Textarea
              id="visit-notes"
              placeholder="Diagnosis summary, prescribed follow-up..."
              value={visitNotes}
              onChange={(e) => setVisitNotes(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCompletingApt(null)}>
              Cancel
            </Button>
            <Button
              disabled={updatingStatus || !completingApt}
              onClick={() =>
                completingApt &&
                updateAppointmentStatus(completingApt._id, "completed", visitNotes)
              }
            >
              {updatingStatus ? "Saving..." : "Mark Completed"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardShell>
  );
}
