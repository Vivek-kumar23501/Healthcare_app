"use client";

import * as React from "react";
import { FilePlus2, Plus, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";

export interface MedicineRow {
  name: string;
  dose: string;
  frequency: string;
  days: number;
}

export interface SavedPrescription {
  _id: string;
  diagnosis: string;
  medicines: MedicineRow[];
  advice: string;
  followUpDate: string;
  createdAt: string;
}

interface PrescriptionFormProps {
  appointmentId: string;
  patientName: string;
  initial?: SavedPrescription | null;
  onSaved?: (rx: SavedPrescription) => void;
}

export function PrescriptionForm({
  appointmentId,
  patientName,
  initial,
  onSaved,
}: PrescriptionFormProps) {
  const { toast } = useToast();
  const [diagnosis, setDiagnosis] = React.useState(initial?.diagnosis || "");
  const [advice, setAdvice] = React.useState(initial?.advice || "");
  const [followUpDate, setFollowUpDate] = React.useState(
    initial?.followUpDate || ""
  );
  const [medicines, setMedicines] = React.useState<MedicineRow[]>(
    initial?.medicines?.length
      ? initial.medicines
      : [{ name: "", dose: "500mg", frequency: "1-0-1 After Meal", days: 5 }]
  );
  const [markCompleted, setMarkCompleted] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  function addMedicine() {
    setMedicines((prev) => [
      ...prev,
      { name: "", dose: "", frequency: "1-0-1", days: 5 },
    ]);
  }

  function removeMedicine(idx: number) {
    setMedicines((prev) => prev.filter((_, i) => i !== idx));
  }

  function updateMedicine(idx: number, patch: Partial<MedicineRow>) {
    setMedicines((prev) =>
      prev.map((m, i) => (i === idx ? { ...m, ...patch } : m))
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const validMeds = medicines.filter((m) => m.name.trim().length > 0);
    setSaving(true);
    try {
      const res = await fetch(`/api/consultation/${appointmentId}/prescription`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          diagnosis,
          medicines: validMeds,
          advice,
          followUpDate,
          markCompleted,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({
          title: "Could not save prescription",
          description: json.error,
          variant: "error",
        });
        return;
      }
      toast({
        title: "Prescription saved",
        description: `Sent to ${patientName}.`,
        variant: "success",
      });
      onSaved?.(json.prescription);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="border-teal-200 shadow-soft">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FilePlus2 className="h-5 w-5 text-teal-600" aria-hidden="true" />
          Write Prescription & Clinical Notes
        </CardTitle>
        <CardDescription>
          Patient: <strong>{patientName}</strong>
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <Label htmlFor="rx-diag">Diagnosis / Clinical Impression *</Label>
            <Textarea
              id="rx-diag"
              required
              minLength={2}
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              placeholder="e.g., Acute viral upper respiratory infection"
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Medicines</Label>
              <Button type="button" size="sm" variant="outline" onClick={addMedicine}>
                <Plus className="h-3.5 w-3.5" />
                Add Medicine
              </Button>
            </div>
            <div className="space-y-2.5">
              {medicines.map((med, idx) => (
                <div
                  key={idx}
                  className="grid gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-12"
                >
                  <Input
                    aria-label="Medicine name"
                    placeholder="Medicine name"
                    value={med.name}
                    onChange={(e) => updateMedicine(idx, { name: e.target.value })}
                    className="sm:col-span-4 bg-white"
                  />
                  <Input
                    aria-label="Dose"
                    placeholder="Dose (500mg)"
                    value={med.dose}
                    onChange={(e) => updateMedicine(idx, { dose: e.target.value })}
                    className="sm:col-span-3 bg-white"
                  />
                  <Input
                    aria-label="Frequency"
                    placeholder="Freq (1-0-1)"
                    value={med.frequency}
                    onChange={(e) =>
                      updateMedicine(idx, { frequency: e.target.value })
                    }
                    className="sm:col-span-3 bg-white"
                  />
                  <div className="flex items-center gap-1.5 sm:col-span-2">
                    <Input
                      type="number"
                      min={1}
                      max={365}
                      aria-label="Days"
                      value={med.days}
                      onChange={(e) =>
                        updateMedicine(idx, { days: Number(e.target.value) || 1 })
                      }
                      className="bg-white"
                    />
                    {medicines.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeMedicine(idx)}
                        aria-label="Remove medicine"
                        className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="rx-advice">Advice / Instructions</Label>
              <Textarea
                id="rx-advice"
                value={advice}
                onChange={(e) => setAdvice(e.target.value)}
                placeholder="Hydration, rest, dietary guidance..."
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rx-followup">Follow-up Date (Optional)</Label>
              <Input
                id="rx-followup"
                type="date"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
              />
              <label className="mt-3 flex items-center gap-2 text-sm text-slate-700 pt-2">
                <input
                  type="checkbox"
                  checked={markCompleted}
                  onChange={(e) => setMarkCompleted(e.target.checked)}
                  className="h-4 w-4 accent-teal-600"
                />
                Mark appointment as completed
              </label>
            </div>
          </div>

          <Button type="submit" disabled={saving}>
            {saving ? "Saving Prescription..." : "Save & Send Prescription"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
