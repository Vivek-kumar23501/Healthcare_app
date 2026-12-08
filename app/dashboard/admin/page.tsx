"use client";

import * as React from "react";
import {
  Building2,
  CalendarCheck,
  KeyRound,
  LayoutDashboard,
  Mail,
  PlusCircle,
  Settings,
  Stethoscope,
  Trash2,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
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
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { formatCurrency, formatDate } from "@/lib/utils";

interface AdminHospital {
  _id: string;
  name: string;
  regNo: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  type: string;
  departments: string[];
  isActive: boolean;
}

interface AdminUser {
  _id: string;
  name: string;
  email: string;
  phone: string;
  gender: string;
  isVerified: boolean;
  isActive: boolean;
  createdAt: string;
}

interface AdminDoctor {
  _id: string;
  name: string;
  email: string;
  specialization: string;
  experience: number;
  licenseNo: string;
  fee: number;
  hospitalName: string;
  hospitalCity: string;
  isActive: boolean;
}

interface AdminContact {
  _id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: "new" | "read";
  createdAt: string;
}

interface AdminOverview {
  stats: {
    totalHospitals: number;
    totalDoctors: number;
    totalUsers: number;
    totalAppointments: number;
    unreadContacts: number;
  };
  charts: {
    statusCounts: { name: string; value: number }[];
    networkDistribution: { category: string; count: number }[];
  };
  hospitals: AdminHospital[];
  users: AdminUser[];
  doctors: AdminDoctor[];
  contacts: AdminContact[];
}

const PIE_COLORS = ["#F59E0B", "#0EA5E9", "#10B981", "#F43F5E"];

export default function AdminDashboardPage() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = React.useState("overview");
  const [loading, setLoading] = React.useState(true);
  const [data, setData] = React.useState<AdminOverview | null>(null);
  const [meEmail, setMeEmail] = React.useState("admin@swasthyakavach.health");
  const [meName, setMeName] = React.useState("Swasthya Kavach Admin");
  const [tempCredBanner, setTempCredBanner] = React.useState<{
    email: string;
    password: string;
  } | null>(null);

  // Register Hospital form state
  const [hName, setHName] = React.useState("");
  const [hRegNo, setHRegNo] = React.useState("");
  const [hEmail, setHEmail] = React.useState("");
  const [hPhone, setHPhone] = React.useState("");
  const [hAddress, setHAddress] = React.useState("");
  const [hCity, setHCity] = React.useState("");
  const [hState, setHState] = React.useState("");
  const [hPincode, setHPincode] = React.useState("");
  const [hType, setHType] = React.useState("Multi-Specialty");
  const [hDepts, setHDepts] = React.useState("Cardiology, Pediatrics, General Medicine");
  const [creatingHospital, setCreatingHospital] = React.useState(false);

  // Confirm dialogs
  const [deleteTarget, setDeleteTarget] = React.useState<AdminHospital | null>(null);
  const [resetTarget, setResetTarget] = React.useState<AdminHospital | null>(null);
  const [busyAction, setBusyAction] = React.useState(false);

  // Contact view dialog
  const [selectedContact, setSelectedContact] = React.useState<AdminContact | null>(null);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, meRes] = await Promise.all([
        fetch("/api/dashboard/admin/overview"),
        fetch("/api/auth/me"),
      ]);
      if (ovRes.ok) {
        setData(await ovRes.json());
      }
      if (meRes.ok) {
        const mj = await meRes.json();
        if (mj.user) {
          setMeEmail(mj.user.email);
          setMeName(mj.user.name);
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  const navItems: DashboardNavItem[] = [
    { id: "overview", label: "Overview & Charts", icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: "register-hospital", label: "Register Hospital", icon: <PlusCircle className="h-4 w-4" /> },
    { id: "manage-hospitals", label: "Manage Hospitals", icon: <Building2 className="h-4 w-4" /> },
    { id: "manage-users", label: "Manage Users", icon: <Users className="h-4 w-4" /> },
    { id: "view-doctors", label: "View Doctors", icon: <Stethoscope className="h-4 w-4" /> },
    {
      id: "contacts",
      label: "Contact Inbox",
      icon: <Mail className="h-4 w-4" />,
      badge: data?.stats.unreadContacts ? `${data.stats.unreadContacts} new` : undefined,
    },
    { id: "settings", label: "Settings", icon: <Settings className="h-4 w-4" /> },
  ];

  async function handleRegisterHospital(e: React.FormEvent) {
    e.preventDefault();
    setCreatingHospital(true);
    setTempCredBanner(null);
    try {
      const departments = hDepts
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await fetch("/api/dashboard/admin/hospitals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: hName,
          regNo: hRegNo,
          email: hEmail,
          phone: hPhone,
          address: hAddress,
          city: hCity,
          state: hState,
          pincode: hPincode,
          type: hType,
          departments,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Registration failed", description: json.error, variant: "error" });
        return;
      }
      if (json.devTempPassword) {
        setTempCredBanner({ email: hEmail, password: json.devTempPassword });
      }
      toast({
        title: "Hospital registered",
        description: "Temporary login credentials sent via email.",
        variant: "success",
      });
      setHName("");
      setHRegNo("");
      setHEmail("");
      setHPhone("");
      setHAddress("");
      setHCity("");
      setHState("");
      setHPincode("");
      await loadData();
      setActiveTab("manage-hospitals");
    } finally {
      setCreatingHospital(false);
    }
  }

  async function handleToggleHospital(h: AdminHospital) {
    const res = await fetch(`/api/dashboard/admin/hospitals/${h._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle-active" }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast({ title: "Failed", description: json.error, variant: "error" });
    } else {
      toast({ title: json.message, variant: "success" });
      await loadData();
    }
  }

  async function handleResetHospitalPassword() {
    if (!resetTarget) return;
    setBusyAction(true);
    try {
      const res = await fetch(`/api/dashboard/admin/hospitals/${resetTarget._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset-password" }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Reset failed", description: json.error, variant: "error" });
      } else {
        if (json.devTempPassword) {
          setTempCredBanner({ email: resetTarget.email, password: json.devTempPassword });
        }
        toast({ title: "Password reset", description: json.message, variant: "success" });
      }
    } finally {
      setBusyAction(false);
      setResetTarget(null);
    }
  }

  async function handleDeleteHospital() {
    if (!deleteTarget) return;
    setBusyAction(true);
    try {
      const res = await fetch(`/api/dashboard/admin/hospitals/${deleteTarget._id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Delete failed", description: json.error, variant: "error" });
      } else {
        toast({ title: "Hospital deleted", variant: "success" });
        await loadData();
      }
    } finally {
      setBusyAction(false);
      setDeleteTarget(null);
    }
  }

  async function handleToggleUser(u: AdminUser) {
    const res = await fetch(`/api/dashboard/admin/users/${u._id}`, {
      method: "PATCH",
    });
    const json = await res.json();
    if (!res.ok) {
      toast({ title: "Action failed", description: json.error, variant: "error" });
    } else {
      toast({ title: json.message, variant: "success" });
      await loadData();
    }
  }

  async function handleMarkContactRead(c: AdminContact) {
    setSelectedContact(c);
    if (c.status === "new") {
      await fetch(`/api/dashboard/admin/contacts/${c._id}`, { method: "PATCH" });
      await loadData();
    }
  }

  return (
    <DashboardShell
      role="admin"
      userName={meName}
      userEmail={meEmail}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      notifications={(data?.contacts || [])
        .filter((c) => c.status === "new")
        .slice(0, 4)
        .map((c) => ({
          id: c._id,
          text: `New message from ${c.name}: ${c.subject}`,
        }))}
    >
      {tempCredBanner && (
        <div className="mb-6 rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-950 flex flex-wrap items-center justify-between gap-2">
          <div>
            <strong>Dev Mail Preview (Hospital Credentials):</strong> Email:{" "}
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
              title="Hospitals"
              value={data?.stats.totalHospitals ?? 0}
              subtitle="Registered facilities"
              icon={<Building2 className="h-6 w-6" />}
              accent="sky"
            />
            <StatCard
              title="Verified Doctors"
              value={data?.stats.totalDoctors ?? 0}
              subtitle="Across all hospitals"
              icon={<Stethoscope className="h-6 w-6" />}
              accent="teal"
            />
            <StatCard
              title="Patients"
              value={data?.stats.totalUsers ?? 0}
              subtitle="OTP verified users"
              icon={<Users className="h-6 w-6" />}
              accent="emerald"
            />
            <StatCard
              title="Appointments"
              value={data?.stats.totalAppointments ?? 0}
              subtitle={`${data?.stats.unreadContacts ?? 0} unread inquiries`}
              icon={<CalendarCheck className="h-6 w-6" />}
              accent="amber"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Platform Network Distribution</CardTitle>
                <CardDescription>
                  Total registered accounts and clinical bookings.
                </CardDescription>
              </CardHeader>
              <CardContent className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data?.charts.networkDistribution || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="category" stroke="#64748B" fontSize={12} />
                    <YAxis allowDecimals={false} stroke="#64748B" fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#0EA5E9" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Appointment Status Breakdown</CardTitle>
                <CardDescription>
                  Distribution across pending, confirmed, completed, and cancelled.
                </CardDescription>
              </CardHeader>
              <CardContent className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data?.charts.statusCounts || []}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={88}
                      label
                    >
                      {(data?.charts.statusCounts || []).map((entry, idx) => (
                        <Cell
                          key={entry.name}
                          fill={PIE_COLORS[idx % PIE_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {activeTab === "register-hospital" && (
        <Card className="max-w-3xl">
          <CardHeader>
            <CardTitle>Register Partner Hospital</CardTitle>
            <CardDescription>
              Provision a hospital portal account. Temporary credentials are
              generated automatically and emailed to the hospital.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleRegisterHospital} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="ah-name">Hospital Name *</Label>
                  <Input
                    id="ah-name"
                    required
                    value={hName}
                    onChange={(e) => setHName(e.target.value)}
                    placeholder="SmartCare Multispecialty Hospital"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ah-reg">Registration Number *</Label>
                  <Input
                    id="ah-reg"
                    required
                    value={hRegNo}
                    onChange={(e) => setHRegNo(e.target.value)}
                    placeholder="REG-KA-2026-101"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ah-email">Official Email *</Label>
                  <Input
                    id="ah-email"
                    type="email"
                    required
                    value={hEmail}
                    onChange={(e) => setHEmail(e.target.value)}
                    placeholder="admin@cityhospital.org"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ah-phone">Phone *</Label>
                  <Input
                    id="ah-phone"
                    required
                    value={hPhone}
                    onChange={(e) => setHPhone(e.target.value)}
                    placeholder="+91 80 4455 6677"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="ah-addr">Street Address *</Label>
                  <Input
                    id="ah-addr"
                    required
                    value={hAddress}
                    onChange={(e) => setHAddress(e.target.value)}
                    placeholder="45 MG Road, Indiranagar"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ah-city">City *</Label>
                  <Input
                    id="ah-city"
                    required
                    value={hCity}
                    onChange={(e) => setHCity(e.target.value)}
                    placeholder="Bengaluru"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ah-state">State *</Label>
                  <Input
                    id="ah-state"
                    required
                    value={hState}
                    onChange={(e) => setHState(e.target.value)}
                    placeholder="Karnataka"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ah-pin">Pincode *</Label>
                  <Input
                    id="ah-pin"
                    required
                    value={hPincode}
                    onChange={(e) => setHPincode(e.target.value)}
                    placeholder="560038"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ah-type">Hospital Type *</Label>
                  <Input
                    id="ah-type"
                    required
                    value={hType}
                    onChange={(e) => setHType(e.target.value)}
                    placeholder="Multi-Specialty"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ah-depts">Departments (comma separated) *</Label>
                <Input
                  id="ah-depts"
                  required
                  value={hDepts}
                  onChange={(e) => setHDepts(e.target.value)}
                />
              </div>

              <Button type="submit" disabled={creatingHospital}>
                <PlusCircle className="h-4 w-4" />
                {creatingHospital
                  ? "Registering Hospital..."
                  : "Register Hospital & Email Credentials"}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {activeTab === "manage-hospitals" && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Manage Hospitals</CardTitle>
              <CardDescription>
                Activate, deactivate, reset credentials, or remove hospitals.
              </CardDescription>
            </div>
            <Button size="sm" onClick={() => setActiveTab("register-hospital")}>
              + Register Hospital
            </Button>
          </CardHeader>
          <CardContent>
            <DataTable
              caption="Registered hospitals"
              data={data?.hospitals || []}
              loading={loading}
              rowKey={(r) => r._id}
              searchPlaceholder="Search hospital name, city, regNo..."
              searchFilter={(r, q) =>
                `${r.name} ${r.city} ${r.regNo} ${r.email}`.toLowerCase().includes(q)
              }
              columns={[
                {
                  key: "name",
                  header: "Hospital",
                  render: (r) => (
                    <div>
                      <p className="font-semibold text-slate-900">{r.name}</p>
                      <p className="text-xs text-slate-500">
                        {r.regNo} · {r.email}
                      </p>
                    </div>
                  ),
                },
                { key: "loc", header: "Location", render: (r) => `${r.city}, ${r.state}` },
                { key: "type", header: "Type", render: (r) => r.type },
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
                        onClick={() => handleToggleHospital(r)}
                      >
                        {r.isActive ? "Deactivate" : "Activate"}
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setResetTarget(r)}
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        Reset Pwd
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => setDeleteTarget(r)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </Button>
                    </div>
                  ),
                },
              ]}
            />
          </CardContent>
        </Card>
      )}

      {activeTab === "manage-users" && (
        <Card>
          <CardHeader>
            <CardTitle>Manage Patients</CardTitle>
            <CardDescription>
              Registered patient accounts with email verification status.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DataTable
              caption="Registered patients"
              data={data?.users || []}
              loading={loading}
              rowKey={(r) => r._id}
              searchPlaceholder="Search patient name, email, phone..."
              searchFilter={(r, q) =>
                `${r.name} ${r.email} ${r.phone}`.toLowerCase().includes(q)
              }
              columns={[
                {
                  key: "name",
                  header: "Patient",
                  render: (r) => (
                    <div>
                      <p className="font-semibold text-slate-900">{r.name}</p>
                      <p className="text-xs text-slate-500">{r.email}</p>
                    </div>
                  ),
                },
                { key: "phone", header: "Phone", render: (r) => r.phone },
                { key: "joined", header: "Joined", render: (r) => formatDate(r.createdAt) },
                {
                  key: "status",
                  header: "Status",
                  render: (r) => (
                    <StatusBadge status={r.isActive ? "active" : "inactive"} />
                  ),
                },
                {
                  key: "actions",
                  header: "Action",
                  render: (r) => (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleToggleUser(r)}
                    >
                      {r.isActive ? "Deactivate" : "Activate"}
                    </Button>
                  ),
                },
              ]}
            />
          </CardContent>
        </Card>
      )}

      {activeTab === "view-doctors" && (
        <Card>
          <CardHeader>
            <CardTitle>All Network Doctors</CardTitle>
            <CardDescription>
              Overview of physicians credentialed across partner hospitals.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DataTable
              caption="Network doctors"
              data={data?.doctors || []}
              loading={loading}
              rowKey={(r) => r._id}
              searchPlaceholder="Search doctor, specialty, hospital..."
              searchFilter={(r, q) =>
                `${r.name} ${r.specialization} ${r.hospitalName} ${r.hospitalCity}`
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
                      <p className="text-xs text-slate-500">{r.licenseNo}</p>
                    </div>
                  ),
                },
                { key: "spec", header: "Specialty", render: (r) => r.specialization },
                { key: "hosp", header: "Hospital", render: (r) => `${r.hospitalName} (${r.hospitalCity})` },
                { key: "fee", header: "Fee", render: (r) => formatCurrency(r.fee) },
                {
                  key: "status",
                  header: "Status",
                  render: (r) => (
                    <StatusBadge status={r.isActive ? "active" : "inactive"} />
                  ),
                },
              ]}
            />
          </CardContent>
        </Card>
      )}

      {activeTab === "contacts" && (
        <Card>
          <CardHeader>
            <CardTitle>Contact Messages Inbox</CardTitle>
            <CardDescription>
              Inquiries submitted from the public Contact Us page.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DataTable
              caption="Contact inbox"
              data={data?.contacts || []}
              loading={loading}
              rowKey={(r) => r._id}
              searchPlaceholder="Search sender, subject..."
              searchFilter={(r, q) =>
                `${r.name} ${r.email} ${r.subject}`.toLowerCase().includes(q)
              }
              columns={[
                {
                  key: "sender",
                  header: "From",
                  render: (r) => (
                    <div>
                      <p className="font-semibold text-slate-900">{r.name}</p>
                      <p className="text-xs text-slate-500">{r.email}</p>
                    </div>
                  ),
                },
                { key: "subject", header: "Subject", render: (r) => r.subject },
                { key: "date", header: "Received", render: (r) => formatDate(r.createdAt) },
                {
                  key: "status",
                  header: "Status",
                  render: (r) => (
                    <Badge variant={r.status === "new" ? "warning" : "neutral"}>
                      {r.status === "new" ? "New" : "Read"}
                    </Badge>
                  ),
                },
                {
                  key: "view",
                  header: "View",
                  render: (r) => (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleMarkContactRead(r)}
                    >
                      Read Message
                    </Button>
                  ),
                },
              ]}
            />
          </CardContent>
        </Card>
      )}

      {activeTab === "settings" && <ChangePasswordCard />}

      <ConfirmDialog
        open={Boolean(resetTarget)}
        onOpenChange={(o) => !o && setResetTarget(null)}
        title="Reset Hospital Password?"
        description={`A new temporary password will be emailed to ${resetTarget?.email}.`}
        confirmLabel="Reset & Email"
        variant="default"
        loading={busyAction}
        onConfirm={handleResetHospitalPassword}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete Hospital?"
        description={`This will permanently remove ${deleteTarget?.name} and all linked doctors and appointments.`}
        confirmLabel="Delete Hospital"
        variant="destructive"
        loading={busyAction}
        onConfirm={handleDeleteHospital}
      />

      <Dialog
        open={Boolean(selectedContact)}
        onOpenChange={(o) => !o && setSelectedContact(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selectedContact?.subject}</DialogTitle>
            <DialogDescription>
              From {selectedContact?.name} ({selectedContact?.email})
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-700 whitespace-pre-wrap">
            {selectedContact?.message}
          </div>
          <DialogFooter>
            <Button onClick={() => setSelectedContact(null)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardShell>
  );
}
