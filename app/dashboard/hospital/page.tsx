"use client";

import * as React from "react";
import {
  Building2,
  CalendarCheck,
  Edit3,
  KeyRound,
  LayoutDashboard,
  Power,
  Settings,
  Stethoscope,
  UserPlus,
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { useSocket } from "@/components/providers/socket-provider";
import { cn, formatCurrency } from "@/lib/utils";

interface HospitalDoctor {
  _id: string;
  userId: string;
  name: string;
  email: string;
  phone: string;
  isActive: boolean;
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
}

interface HospitalAppointment {
  _id: string;
  patientName: string;
  doctorName: string;
  specialization: string;
  date: string;
  slot: string;
  consultationType?: string;
  callStatus?: string;
  status: string;
  reason: string;
}

interface HospitalOverview {
  mustChangePassword: boolean;
  hospital: {
    _id: string;
    name: string;
    regNo: string;
    email: string;
    phone: string;
    address: string;
    city: string;
    state: string;
    pincode: string;
    type: string;
    departments: string[];
  };
  stats: {
    totalDoctors: number;
    activeDoctors: number;
    totalAppointments: number;
    pendingAppointments: number;
  };
  doctors: HospitalDoctor[];
  appointments: HospitalAppointment[];
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function HospitalDashboardPage() {
  const { toast } = useToast();
  const { socket } = useSocket();
  const [activeTab, setActiveTab] = React.useState("overview");
  const [loading, setLoading] = React.useState(true);
  const [data, setData] = React.useState<HospitalOverview | null>(null);
  const [tempCredBanner, setTempCredBanner] = React.useState<{
    email: string;
    password: string;
  } | null>(null);

  // Register Doctor state
  const [docName, setDocName] = React.useState("");
  const [docEmail, setDocEmail] = React.useState("");
  const [docPhone, setDocPhone] = React.useState("");
  const [docSpec, setDocSpec] = React.useState("");
  const [docQual, setDocQual] = React.useState("");
  const [docExp, setDocExp] = React.useState("5");
  const [docLicense, setDocLicense] = React.useState("");
  const [docFee, setDocFee] = React.useState("600");
  const [docDays, setDocDays] = React.useState<string[]>([
    "Mon",
    "Tue",
    "Wed",
    "Thu",
    "Fri",
  ]);
  const [docStart, setDocStart] = React.useState("09:00");
  const [docEnd, setDocEnd] = React.useState("17:00");
  const [creatingDoc, setCreatingDoc] = React.useState(false);

  // Edit doctor modal
  const [editingDoc, setEditingDoc] = React.useState<HospitalDoctor | null>(null);
  const [savingEdit, setSavingEdit] = React.useState(false);

  // Reset password confirm
  const [resetDoc, setResetDoc] = React.useState<HospitalDoctor | null>(null);
  const [actionBusy, setActionBusy] = React.useState(false);

  // Hospital Profile form
  const [hName, setHName] = React.useState("");
  const [hPhone, setHPhone] = React.useState("");
  const [hAddress, setHAddress] = React.useState("");
  const [hCity, setHCity] = React.useState("");
  const [hState, setHState] = React.useState("");
  const [hPin, setHPin] = React.useState("");
  const [hType, setHType] = React.useState("");
  const [hDepts, setHDepts] = React.useState("");
  const [savingProfile, setSavingProfile] = React.useState(false);

  const loadData = React.useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch("/api/dashboard/hospital/overview", {
        cache: "no-store",
      });
      if (res.ok) {
        const json: HospitalOverview = await res.json();
        setData(json);
        if (!silent) {
          setHName(json.hospital.name);
          setHPhone(json.hospital.phone);
          setHAddress(json.hospital.address);
          setHCity(json.hospital.city);
          setHState(json.hospital.state);
          setHPin(json.hospital.pincode);
          setHType(json.hospital.type);
          setHDepts(json.hospital.departments.join(", "));
        }
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadData(false);
  }, [loadData]);

  React.useEffect(() => {
    const onSilentSync = () => {
      if (document.visibilityState === "visible") {
        loadData(true);
      }
    };
    window.addEventListener("focus", onSilentSync);
    const timer = setInterval(onSilentSync, 5000);

    if (socket) {
      const onLive = () => loadData(true);
      socket.on("appointment:created", onLive);
      socket.on("appointment:updated", onLive);
      return () => {
        window.removeEventListener("focus", onSilentSync);
        clearInterval(timer);
        socket.off("appointment:created", onLive);
        socket.off("appointment:updated", onLive);
      };
    }

    return () => {
      window.removeEventListener("focus", onSilentSync);
      clearInterval(timer);
    };
  }, [socket, loadData]);

  const navItems: DashboardNavItem[] = [
    { id: "overview", label: "Overview", icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: "register-doctor", label: "Register Doctor", icon: <UserPlus className="h-4 w-4" /> },
    { id: "manage-doctors", label: "Manage Doctors", icon: <Stethoscope className="h-4 w-4" /> },
    { id: "appointments", label: "Appointments", icon: <CalendarCheck className="h-4 w-4" /> },
    { id: "profile", label: "Hospital Profile", icon: <Building2 className="h-4 w-4" /> },
    { id: "settings", label: "Settings", icon: <Settings className="h-4 w-4" /> },
  ];

  async function handleRegisterDoctor(e: React.FormEvent) {
    e.preventDefault();
    setCreatingDoc(true);
    setTempCredBanner(null);
    try {
      const res = await fetch("/api/dashboard/hospital/doctors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: docName,
          email: docEmail,
          phone: docPhone,
          specialization: docSpec,
          qualification: docQual,
          experience: Number(docExp),
          licenseNo: docLicense,
          fee: Number(docFee),
          days: docDays,
          startTime: docStart,
          endTime: docEnd,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Registration failed", description: json.error, variant: "error" });
        return;
      }
      if (json.devTempPassword) {
        setTempCredBanner({ email: docEmail, password: json.devTempPassword });
      }
      toast({
        title: "Doctor registered",
        description: "Temporary login credentials sent via email.",
        variant: "success",
      });
      setDocName("");
      setDocEmail("");
      setDocPhone("");
      setDocSpec("");
      setDocQual("");
      setDocLicense("");
      await loadData();
      setActiveTab("manage-doctors");
    } finally {
      setCreatingDoc(false);
    }
  }

  async function handleToggleActive(doc: HospitalDoctor) {
    const res = await fetch(`/api/dashboard/hospital/doctors/${doc._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle-active" }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast({ title: "Action failed", description: json.error, variant: "error" });
    } else {
      toast({ title: json.message, variant: "success" });
      await loadData();
    }
  }

  async function handleResetDoctorPassword() {
    if (!resetDoc) return;
    setActionBusy(true);
    try {
      const res = await fetch(`/api/dashboard/hospital/doctors/${resetDoc._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset-password" }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Reset failed", description: json.error, variant: "error" });
      } else {
        if (json.devTempPassword) {
          setTempCredBanner({ email: resetDoc.email, password: json.devTempPassword });
        }
        toast({ title: "Password reset", description: json.message, variant: "success" });
      }
    } finally {
      setActionBusy(false);
      setResetDoc(null);
    }
  }

  async function handleSaveEditDoctor(e: React.FormEvent) {
    e.preventDefault();
    if (!editingDoc) return;
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/dashboard/hospital/doctors/${editingDoc._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editingDoc.name,
          phone: editingDoc.phone,
          specialization: editingDoc.specialization,
          qualification: editingDoc.qualification,
          experience: editingDoc.experience,
          fee: editingDoc.fee,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Update failed", description: json.error, variant: "error" });
        return;
      }
      toast({ title: "Doctor updated", variant: "success" });
      setEditingDoc(null);
      await loadData();
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleSaveHospitalProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/dashboard/hospital/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: hName,
          phone: hPhone,
          address: hAddress,
          city: hCity,
          state: hState,
          pincode: hPin,
          type: hType,
          departments: hDepts
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Update failed", description: json.error, variant: "error" });
        return;
      }
      toast({ title: "Hospital profile saved", variant: "success" });
      await loadData();
    } finally {
      setSavingProfile(false);
    }
  }

  if (!loading && data?.mustChangePassword) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-sky-50 via-white to-teal-50/70 flex items-center justify-center p-4">
        <ChangePasswordCard forced onSuccess={loadData} />
      </div>
    );
  }

  return (
    <DashboardShell
      role="hospital"
      userName={data?.hospital.name || "Hospital"}
      userEmail={data?.hospital.email || ""}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      notifications={(data?.appointments || [])
        .filter((a) => a.status === "pending")
        .slice(0, 3)
        .map((a) => ({
          id: a._id,
          text: `${a.patientName} booked ${a.doctorName} (${a.date})`,
        }))}
    >
      {tempCredBanner && (
        <div className="mb-6 rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-950 flex flex-wrap items-center justify-between gap-2">
          <div>
            <strong>Dev Mail Preview (Doctor Credentials):</strong> Email:{" "}
            <code>{tempCredBanner.email}</code> · Temp Password:{" "}
            <code className="rounded bg-white px-2 py-0.5 font-bold">
              {tempCredBanner.password}
            </code>
          </div>
          <Button size="sm" variant="outline" onClick={() => setTempCredBanner(null)}>
            Dismiss
          </Button>
        </div>
      )}

      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Total Doctors"
              value={data?.stats.totalDoctors ?? 0}
              subtitle="Affiliated physicians"
              icon={<Stethoscope className="h-6 w-6" />}
              accent="sky"
            />
            <StatCard
              title="Active Doctors"
              value={data?.stats.activeDoctors ?? 0}
              subtitle="Currently bookable"
              icon={<Power className="h-6 w-6" />}
              accent="emerald"
            />
            <StatCard
              title="Appointments"
              value={data?.stats.totalAppointments ?? 0}
              subtitle="Hospital-wide total"
              icon={<CalendarCheck className="h-6 w-6" />}
              accent="teal"
            />
            <StatCard
              title="Pending Visits"
              value={data?.stats.pendingAppointments ?? 0}
              subtitle="Awaiting doctor action"
              icon={<Building2 className="h-6 w-6" />}
              accent="amber"
            />
          </div>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Recent Hospital Appointments</CardTitle>
                <CardDescription>Live overview across your departments.</CardDescription>
              </div>
              <Button size="sm" onClick={() => setActiveTab("register-doctor")}>
                + Register Doctor
              </Button>
            </CardHeader>
            <CardContent>
              <DataTable
                caption="Recent hospital appointments"
                data={(data?.appointments || []).slice(0, 5)}
                loading={loading}
                rowKey={(r) => r._id}
                emptyMessage="No hospital appointments yet."
                columns={[
                  { key: "patient", header: "Patient", render: (r) => r.patientName },
                  { key: "doctor", header: "Doctor", render: (r) => r.doctorName },
                  { key: "spec", header: "Department", render: (r) => r.specialization },
                  { key: "when", header: "Date & Slot", render: (r) => `${r.date} · ${r.slot}` },
                  { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
                ]}
              />
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === "register-doctor" && (
        <Card className="max-w-3xl">
          <CardHeader>
            <CardTitle>Register New Doctor</CardTitle>
            <CardDescription>
              Create a verified physician account linked to{" "}
              <strong>{data?.hospital.name}</strong>. A temporary password will
              be emailed automatically.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleRegisterDoctor} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="rd-name">Doctor Full Name *</Label>
                  <Input
                    id="rd-name"
                    required
                    value={docName}
                    onChange={(e) => setDocName(e.target.value)}
                    placeholder="Dr. Anjali Verma"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="rd-email">Email Address *</Label>
                  <Input
                    id="rd-email"
                    type="email"
                    required
                    value={docEmail}
                    onChange={(e) => setDocEmail(e.target.value)}
                    placeholder="dr.anjali@hospital.org"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="rd-phone">Phone Number *</Label>
                  <Input
                    id="rd-phone"
                    required
                    value={docPhone}
                    onChange={(e) => setDocPhone(e.target.value)}
                    placeholder="+91 9876543210"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="rd-spec">Specialization *</Label>
                  <Input
                    id="rd-spec"
                    required
                    value={docSpec}
                    onChange={(e) => setDocSpec(e.target.value)}
                    placeholder="Cardiology"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="rd-qual">Qualification *</Label>
                  <Input
                    id="rd-qual"
                    required
                    value={docQual}
                    onChange={(e) => setDocQual(e.target.value)}
                    placeholder="MBBS, MD (Cardiology)"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="rd-lic">Medical License Number *</Label>
                  <Input
                    id="rd-lic"
                    required
                    value={docLicense}
                    onChange={(e) => setDocLicense(e.target.value)}
                    placeholder="MCI-2026-88421"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="rd-exp">Experience (Years) *</Label>
                  <Input
                    id="rd-exp"
                    type="number"
                    min={0}
                    required
                    value={docExp}
                    onChange={(e) => setDocExp(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="rd-fee">Consultation Fee (INR) *</Label>
                  <Input
                    id="rd-fee"
                    type="number"
                    min={0}
                    required
                    value={docFee}
                    onChange={(e) => setDocFee(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Available Days *</Label>
                <div className="flex flex-wrap gap-2">
                  {WEEKDAYS.map((d) => {
                    const selected = docDays.includes(d);
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() =>
                          setDocDays((prev) =>
                            prev.includes(d)
                              ? prev.filter((x) => x !== d)
                              : [...prev, d]
                          )
                        }
                        className={cn(
                          "min-h-[38px] rounded-lg px-3 text-xs font-semibold border",
                          selected
                            ? "bg-sky-600 text-white border-sky-600"
                            : "bg-white text-slate-700 border-slate-200"
                        )}
                      >
                        {d}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 max-w-md">
                <div className="space-y-1.5">
                  <Label htmlFor="rd-start">Start Time</Label>
                  <Input
                    id="rd-start"
                    type="time"
                    value={docStart}
                    onChange={(e) => setDocStart(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="rd-end">End Time</Label>
                  <Input
                    id="rd-end"
                    type="time"
                    value={docEnd}
                    onChange={(e) => setDocEnd(e.target.value)}
                  />
                </div>
              </div>

              <Button type="submit" disabled={creatingDoc}>
                <UserPlus className="h-4 w-4" />
                {creatingDoc ? "Registering Doctor..." : "Register Doctor & Email Credentials"}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {activeTab === "manage-doctors" && (
        <Card>
          <CardHeader>
            <CardTitle>Manage Hospital Doctors</CardTitle>
            <CardDescription>
              Edit profiles, toggle active status, or issue password resets.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DataTable
              caption="Hospital doctors"
              data={data?.doctors || []}
              loading={loading}
              rowKey={(r) => r._id}
              searchPlaceholder="Search doctor name, specialty, license..."
              searchFilter={(r, q) =>
                `${r.name} ${r.specialization} ${r.licenseNo} ${r.email}`
                  .toLowerCase()
                  .includes(q)
              }
              columns={[
                {
                  key: "name",
                  header: "Doctor",
                  render: (r) => (
                    <div>
                      <p className="font-semibold text-slate-900">{r.name}</p>
                      <p className="text-xs text-slate-500">{r.email}</p>
                    </div>
                  ),
                },
                { key: "spec", header: "Specialty", render: (r) => r.specialization },
                { key: "fee", header: "Fee", render: (r) => formatCurrency(r.fee) },
                {
                  key: "status",
                  header: "Status",
                  render: (r) => (
                    <StatusBadge status={r.isActive ? "active" : "inactive"} />
                  ),
                },
                {
                  key: "actions",
                  header: "Actions",
                  render: (r) => (
                    <div className="flex flex-wrap gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setEditingDoc(r)}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleToggleActive(r)}
                      >
                        {r.isActive ? "Deactivate" : "Activate"}
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setResetDoc(r)}
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        Reset Pwd
                      </Button>
                    </div>
                  ),
                },
              ]}
            />
          </CardContent>
        </Card>
      )}

      {activeTab === "appointments" && (
        <Card>
          <CardHeader>
            <CardTitle>Hospital Appointments Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <DataTable
              caption="Hospital appointments"
              data={data?.appointments || []}
              loading={loading}
              rowKey={(r) => r._id}
              searchPlaceholder="Search patient, doctor, or status..."
              searchFilter={(r, q) =>
                `${r.patientName} ${r.doctorName} ${r.specialization} ${r.status}`
                  .toLowerCase()
                  .includes(q)
              }
              columns={[
                { key: "patient", header: "Patient", render: (r) => r.patientName },
                { key: "doctor", header: "Doctor", render: (r) => r.doctorName },
                { key: "spec", header: "Department", render: (r) => r.specialization },
                {
                  key: "mode",
                  header: "Mode",
                  render: (r) => (
                    <StatusBadge status={r.consultationType || "in-person"} />
                  ),
                },
                { key: "when", header: "Date & Slot", render: (r) => `${r.date} · ${r.slot}` },
                { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
              ]}
            />
          </CardContent>
        </Card>
      )}

      {activeTab === "profile" && (
        <Card className="max-w-2xl">
          <CardHeader>
            <CardTitle>Hospital Profile</CardTitle>
            <CardDescription>
              Registration No: {data?.hospital.regNo}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveHospitalProfile} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="hp-name">Hospital Name</Label>
                  <Input
                    id="hp-name"
                    required
                    value={hName}
                    onChange={(e) => setHName(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="hp-phone">Contact Phone</Label>
                  <Input
                    id="hp-phone"
                    required
                    value={hPhone}
                    onChange={(e) => setHPhone(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="hp-type">Facility Type</Label>
                  <Input
                    id="hp-type"
                    required
                    value={hType}
                    onChange={(e) => setHType(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="hp-city">City</Label>
                  <Input
                    id="hp-city"
                    required
                    value={hCity}
                    onChange={(e) => setHCity(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="hp-state">State</Label>
                  <Input
                    id="hp-state"
                    required
                    value={hState}
                    onChange={(e) => setHState(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="hp-pin">Pincode</Label>
                  <Input
                    id="hp-pin"
                    required
                    value={hPin}
                    onChange={(e) => setHPin(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="hp-addr">Address</Label>
                <Input
                  id="hp-addr"
                  required
                  value={hAddress}
                  onChange={(e) => setHAddress(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="hp-depts">Departments (comma separated)</Label>
                <Input
                  id="hp-depts"
                  required
                  value={hDepts}
                  onChange={(e) => setHDepts(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={savingProfile}>
                {savingProfile ? "Saving..." : "Update Hospital Profile"}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {activeTab === "settings" && <ChangePasswordCard />}

      {/* Edit Doctor Modal */}
      <Dialog open={Boolean(editingDoc)} onOpenChange={(o) => !o && setEditingDoc(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Doctor Profile</DialogTitle>
            <DialogDescription>{editingDoc?.email}</DialogDescription>
          </DialogHeader>
          {editingDoc && (
            <form onSubmit={handleSaveEditDoctor} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="ed-name">Full Name</Label>
                <Input
                  id="ed-name"
                  value={editingDoc.name}
                  onChange={(e) =>
                    setEditingDoc({ ...editingDoc, name: e.target.value })
                  }
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="ed-spec">Specialization</Label>
                  <Input
                    id="ed-spec"
                    value={editingDoc.specialization}
                    onChange={(e) =>
                      setEditingDoc({ ...editingDoc, specialization: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ed-fee">Fee (INR)</Label>
                  <Input
                    id="ed-fee"
                    type="number"
                    value={editingDoc.fee}
                    onChange={(e) =>
                      setEditingDoc({ ...editingDoc, fee: Number(e.target.value) })
                    }
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ed-qual">Qualification</Label>
                <Input
                  id="ed-qual"
                  value={editingDoc.qualification}
                  onChange={(e) =>
                    setEditingDoc({ ...editingDoc, qualification: e.target.value })
                  }
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setEditingDoc(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={savingEdit}>
                  {savingEdit ? "Saving..." : "Save Changes"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(resetDoc)}
        onOpenChange={(o) => !o && setResetDoc(null)}
        title="Reset Doctor Password?"
        description={`A new temporary password will be generated and emailed to ${resetDoc?.email}. They must change it on next login.`}
        confirmLabel="Reset & Email"
        variant="default"
        loading={actionBusy}
        onConfirm={handleResetDoctorPassword}
      />
    </DashboardShell>
  );
}
