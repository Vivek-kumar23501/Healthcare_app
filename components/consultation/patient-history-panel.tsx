"use client";

import * as React from "react";
import {
  Activity,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileText,
  ShieldAlert,
  User,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatDate } from "@/lib/utils";

interface HistoryPayload {
  patient: {
    id: string;
    name: string;
    age: number | null;
    dob: string;
    gender: string;
    phone: string;
    bloodGroup: string;
    allergies: string;
    chronicConditions: string;
    vitals: {
      _id?: string;
      recordedAt: string;
      bp?: string;
      heartRate?: string;
      temp?: string;
      weight?: string;
      note?: string;
    }[];
  };
  appointments: {
    _id: string;
    date: string;
    slot: string;
    consultationType: string;
    reason: string;
    status: string;
    notes: string;
    doctorName: string;
    specialization: string;
    hospitalName: string;
  }[];
  prescriptions: {
    _id: string;
    doctorName: string;
    specialization: string;
    diagnosis: string;
    medicines: { name: string; dose: string; frequency: string; days: number }[];
    advice: string;
    followUpDate: string;
    createdAt: string;
  }[];
  reports: {
    _id: string;
    title: string;
    category: string;
    fileName: string;
    fileUrl: string;
    mimeType: string;
    uploadedAt: string;
  }[];
}

export function PatientHistoryPanel({
  patientId,
  appointmentId,
}: {
  patientId: string;
  appointmentId?: string;
}) {
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [data, setData] = React.useState<HistoryPayload | null>(null);
  const [expandedRx, setExpandedRx] = React.useState<Record<string, boolean>>({});

  React.useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const qs = appointmentId ? `?appointmentId=${appointmentId}` : "";
        const res = await fetch(`/api/doctor/patient-history/${patientId}${qs}`);
        const json = await res.json();
        if (!res.ok) {
          if (active) setError(json.error || "Unable to load patient history.");
          return;
        }
        if (active) setData(json);
      } catch {
        if (active) setError("Network error while loading history.");
      } finally {
        if (active) setLoading(false);
      }
    }
    if (patientId) load();
    return () => {
      active = false;
    };
  }, [patientId, appointmentId]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 flex items-start gap-2">
        <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
        <span>{error || "Patient history unavailable."}</span>
      </div>
    );
  }

  const { patient, appointments, prescriptions, reports } = data;

  return (
    <div className="space-y-5 text-sm">
      {/* Patient Medical Profile */}
      <div className="rounded-2xl border border-sky-100 bg-sky-50/50 p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-heading font-semibold text-slate-900">
            <User className="h-4 w-4 text-sky-600" aria-hidden="true" />
            <span>{patient.name}</span>
          </div>
          <Badge variant="teal">{patient.bloodGroup}</Badge>
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
          <p>
            <strong>Age / Gender:</strong>{" "}
            {patient.age !== null ? `${patient.age} yrs` : "—"} · {patient.gender}
          </p>
          <p>
            <strong>Phone:</strong> {patient.phone}
          </p>
        </div>
        <div className="space-y-1 text-xs">
          <p className="text-rose-800">
            <strong>Allergies:</strong> {patient.allergies}
          </p>
          <p className="text-slate-700">
            <strong>Chronic Conditions:</strong> {patient.chronicConditions}
          </p>
        </div>
      </div>

      {/* Patient Self-Logged Vitals */}
      <div className="space-y-2">
        <h3 className="flex items-center gap-1.5 font-heading text-xs font-semibold uppercase tracking-wider text-slate-500">
          <Activity className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
          Patient Vitals & Notes ({patient.vitals.length})
        </h3>
        {patient.vitals.length === 0 ? (
          <p className="text-xs text-slate-500">No vitals logged by patient.</p>
        ) : (
          <div className="space-y-2">
            {patient.vitals.slice(0, 5).map((v, idx) => (
              <div
                key={v._id || idx}
                className="rounded-xl border border-slate-200 bg-white p-3 text-xs space-y-1"
              >
                <div className="flex items-center justify-between text-slate-400">
                  <span>{formatDate(v.recordedAt)}</span>
                </div>
                <div className="flex flex-wrap gap-2 font-medium text-slate-800">
                  {v.bp && <span>BP: {v.bp}</span>}
                  {v.heartRate && <span>HR: {v.heartRate}</span>}
                  {v.temp && <span>Temp: {v.temp}</span>}
                  {v.weight && <span>Wt: {v.weight}</span>}
                </div>
                {v.note && <p className="text-slate-600">{v.note}</p>}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Prescriptions Timeline (Newest First, Expandable) */}
      <div className="space-y-2">
        <h3 className="font-heading text-xs font-semibold uppercase tracking-wider text-slate-500">
          Prescriptions & Clinical Notes ({prescriptions.length})
        </h3>
        {prescriptions.length === 0 ? (
          <p className="text-xs text-slate-500">No previous prescriptions.</p>
        ) : (
          <div className="space-y-2">
            {prescriptions.map((rx) => {
              const open = Boolean(expandedRx[rx._id]);
              return (
                <div
                  key={rx._id}
                  className="rounded-xl border border-slate-200 bg-white p-3"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedRx((prev) => ({ ...prev, [rx._id]: !open }))
                    }
                    className="flex w-full items-center justify-between text-left"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{rx.diagnosis}</p>
                      <p className="text-xs text-slate-500">
                        {rx.doctorName} ({rx.specialization}) ·{" "}
                        {formatDate(rx.createdAt)}
                      </p>
                    </div>
                    {open ? (
                      <ChevronUp className="h-4 w-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-slate-400" />
                    )}
                  </button>
                  {open && (
                    <div className="mt-2.5 border-t border-slate-100 pt-2.5 text-xs space-y-1.5">
                      {rx.medicines.map((m, i) => (
                        <p key={i} className="text-slate-700">
                          • <strong>{m.name}</strong> ({m.dose}) — {m.frequency} ×{" "}
                          {m.days}d
                        </p>
                      ))}
                      {rx.advice && (
                        <p className="text-slate-600">
                          <strong>Advice:</strong> {rx.advice}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Uploaded Medical Reports */}
      <div className="space-y-2">
        <h3 className="font-heading text-xs font-semibold uppercase tracking-wider text-slate-500">
          Uploaded Medical Reports ({reports.length})
        </h3>
        {reports.length === 0 ? (
          <p className="text-xs text-slate-500">No uploaded reports.</p>
        ) : (
          <div className="space-y-2">
            {reports.map((rep) => (
              <a
                key={rep._id}
                href={rep.fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3 hover:border-sky-300 hover:bg-sky-50/40"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText className="h-4 w-4 shrink-0 text-sky-600" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">
                      {rep.title}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {rep.category} · {formatDate(rep.uploadedAt)}
                    </p>
                  </div>
                </div>
                <ExternalLink className="h-4 w-4 shrink-0 text-sky-600" aria-hidden="true" />
              </a>
            ))}
          </div>
        )}
      </div>

      {/* Previous Appointments */}
      <div className="space-y-2">
        <h3 className="font-heading text-xs font-semibold uppercase tracking-wider text-slate-500">
          Appointment History ({appointments.length})
        </h3>
        <div className="space-y-2">
          {appointments.slice(0, 8).map((a) => (
            <div
              key={a._id}
              className="rounded-xl border border-slate-200 bg-white p-3 text-xs space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-900">
                  {a.date} · {a.slot}
                </span>
                <StatusBadge status={a.status} />
              </div>
              <p className="text-slate-600">
                {a.doctorName} ({a.hospitalName})
              </p>
              <p className="text-slate-700">{a.reason}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
