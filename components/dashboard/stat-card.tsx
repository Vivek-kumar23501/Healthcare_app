import * as React from "react";
import { Card, CardContent } from "@/components/ui/card";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  accent?: "sky" | "teal" | "amber" | "emerald";
}

const ACCENT_CLASSES = {
  sky: "bg-sky-50 text-sky-600 border-sky-100",
  teal: "bg-teal-50 text-teal-600 border-teal-100",
  amber: "bg-amber-50 text-amber-600 border-amber-100",
  emerald: "bg-emerald-50 text-emerald-600 border-emerald-100",
};

export function StatCard({
  title,
  value,
  subtitle,
  icon,
  accent = "sky",
}: StatCardProps) {
  return (
    <Card className="border-slate-200/80">
      <CardContent className="flex items-center justify-between p-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {title}
          </p>
          <p className="mt-1.5 font-heading text-2xl font-bold text-slate-900">
            {value}
          </p>
          {subtitle && (
            <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
          )}
        </div>
        <div
          className={`flex h-12 w-12 items-center justify-center rounded-xl border ${ACCENT_CLASSES[accent]}`}
        >
          {icon}
        </div>
      </CardContent>
    </Card>
  );
}
