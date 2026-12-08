"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  HeartPulse,
  Hospital,
  Lock,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import type { UserRole } from "@/models/User";

const ROLE_META: Record<
  UserRole,
  {
    title: string;
    subtitle: string;
    badge: string;
    icon: React.ComponentType<{ className?: string }>;
    accent: string;
  }
> = {
  user: {
    title: "Patient Sign In",
    subtitle: "Access your appointments, doctors, and personal health dashboard.",
    badge: "Patient Portal",
    icon: HeartPulse,
    accent: "bg-sky-100 text-sky-600",
  },
  doctor: {
    title: "Doctor Sign In",
    subtitle: "Manage patient consultations, clinical schedule, and appointments.",
    badge: "Physician Portal",
    icon: Stethoscope,
    accent: "bg-teal-100 text-teal-600",
  },
  hospital: {
    title: "Hospital Sign In",
    subtitle: "Onboard doctors, manage clinical teams, and oversee hospital care.",
    badge: "Hospital Portal",
    icon: Hospital,
    accent: "bg-sky-100 text-sky-700",
  },
  admin: {
    title: "Admin Sign In",
    subtitle: "Govern hospitals, users, platform telemetry, and support messages.",
    badge: "System Administration",
    icon: ShieldCheck,
    accent: "bg-slate-900 text-white",
  },
};

export function RoleLoginForm({ role }: { role: UserRole }) {
  const router = useRouter();
  const { toast } = useToast();
  const meta = ROLE_META[role];
  const Icon = meta.icon;

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, role }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid email or password.");
        return;
      }
      toast({
        title: "Welcome back",
        description: `Signed in as ${data.user?.name || role}.`,
        variant: "success",
      });
      window.dispatchEvent(new Event("swasthya:login"));
      router.push(data.redirectTo || `/dashboard/${role}`);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="w-full max-w-md border-sky-100 shadow-soft">
      <CardContent className="p-7 sm:p-8 space-y-6">
        <div className="space-y-3 text-center">
          <div
            className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${meta.accent}`}
          >
            <Icon className="h-7 w-7" aria-hidden="true" />
          </div>
          <div>
            <Badge variant="default">{meta.badge}</Badge>
            <h1 className="mt-2 font-heading text-2xl font-bold text-slate-900">
              {meta.title}
            </h1>
            <p className="mt-1 text-sm text-slate-600">{meta.subtitle}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="login-email">
              Email Address <span aria-hidden="true">*</span>
            </Label>
            <Input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError(null);
              }}
              placeholder="name@example.com"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="login-password">
                Password <span aria-hidden="true">*</span>
              </Label>
              {role === "user" && (
                <Link
                  href="/forgot-password"
                  className="text-xs font-semibold text-sky-700 hover:underline"
                >
                  Forgot password?
                </Link>
              )}
            </div>
            <div className="relative">
              <Input
                id="login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Enter your password"
                className="pr-12"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-pressed={showPassword}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <Button type="submit" disabled={submitting} className="w-full">
            <Lock className="h-4 w-4" aria-hidden="true" />
            {submitting ? "Signing in..." : "Sign In"}
          </Button>
        </form>

        <div className="space-y-2 border-t border-slate-100 pt-4 text-center text-xs text-slate-600">
          {role === "user" ? (
            <p>
              New to Swasthya Kavach?{" "}
              <Link href="/signup" className="font-semibold text-sky-700 hover:underline">
                Create a Patient Account
              </Link>
            </p>
          ) : (
            <p>
              Accounts for this portal are provisioned by{" "}
              {role === "doctor" ? "your affiliated Hospital" : "Swasthya Kavach Admin"}.
            </p>
          )}
          <p>
            Wrong portal?{" "}
            <Link href="/login/select" className="font-semibold text-teal-700 hover:underline">
              Switch login portal
            </Link>
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
