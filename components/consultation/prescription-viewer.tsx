"use client";

import { Download, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { SavedPrescription } from "@/components/consultation/prescription-form";

interface PrescriptionViewerProps {
  prescription: SavedPrescription;
  doctorName: string;
  hospitalName?: string;
  date: string;
}

export function PrescriptionViewer({
  prescription,
  doctorName,
  hospitalName,
  date,
}: PrescriptionViewerProps) {
  function handleDownload() {
    const medsText = prescription.medicines
      .map(
        (m, i) =>
          `${i + 1}. ${m.name} — ${m.dose} | ${m.frequency} for ${m.days} day(s)`
      )
      .join("\n");

    const text = [
      "SWASTHYA KAVACH — DIGITAL PRESCRIPTION",
      "======================================",
      `Doctor: ${doctorName}`,
      hospitalName ? `Hospital: ${hospitalName}` : "",
      `Consultation Date: ${date}`,
      "",
      `Diagnosis: ${prescription.diagnosis}`,
      "",
      "Medicines:",
      medsText || "None prescribed",
      "",
      `Advice: ${prescription.advice || "—"}`,
      prescription.followUpDate ? `Follow-up Date: ${prescription.followUpDate}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `prescription-${date}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4 rounded-2xl border border-teal-200 bg-teal-50/30 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Badge variant="teal">Digital Prescription</Badge>
          <p className="mt-1.5 font-heading font-semibold text-slate-900">
            {doctorName} {hospitalName ? `· ${hospitalName}` : ""}
          </p>
          <p className="text-xs text-slate-500">Consultation Date: {date}</p>
        </div>
        <Button type="button" size="sm" variant="outline" onClick={handleDownload}>
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Download
        </Button>
      </div>

      <div className="rounded-xl bg-white p-3.5 border border-slate-200">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Diagnosis
        </p>
        <p className="mt-1 text-sm text-slate-900">{prescription.diagnosis}</p>
      </div>

      {prescription.medicines.length > 0 && (
        <div className="rounded-xl bg-white p-3.5 border border-slate-200 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Prescribed Medicines
          </p>
          <ul className="divide-y divide-slate-100 text-sm">
            {prescription.medicines.map((m, idx) => (
              <li
                key={idx}
                className="flex flex-wrap items-center justify-between gap-2 py-1.5"
              >
                <span className="font-medium text-slate-900 inline-flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
                  {m.name} ({m.dose})
                </span>
                <span className="text-xs text-slate-600">
                  {m.frequency} · {m.days} days
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {(prescription.advice || prescription.followUpDate) && (
        <div className="rounded-xl bg-white p-3.5 border border-slate-200 text-sm space-y-1">
          {prescription.advice && (
            <p className="text-slate-700">
              <strong>Advice:</strong> {prescription.advice}
            </p>
          )}
          {prescription.followUpDate && (
            <p className="text-sky-700 font-medium">
              <strong>Follow-up:</strong> {prescription.followUpDate}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
