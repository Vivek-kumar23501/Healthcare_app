"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, HeartPulse, UserPlus } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { OtpVerificationPanel } from "@/components/auth/otp-input-boxes";

export default function SignupPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [step, setStep] = React.useState<"details" | "otp">("details");
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [gender, setGender] = React.useState("Male");
  const [dob, setDob] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [showPwd, setShowPwd] = React.useState(false);

  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/signup/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone,
          password,
          confirmPassword,
          gender,
          dob,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to send OTP.");
        return;
      }
      toast({
        title: "Verification code sent",
        description: data.devPreview
          ? "SMTP not configured — check your server terminal for the 6-digit OTP."
          : "Check your email inbox for the 6-digit OTP.",
        variant: "success",
      });
      setStep("otp");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifyOtp(otp: string) {
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/signup/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "OTP verification failed.");
        return;
      }
      toast({
        title: "Account created!",
        description: "Your patient account is verified and ready.",
        variant: "success",
      });
      window.dispatchEvent(new Event("swasthya:login"));
      router.push(data.redirectTo || "/dashboard/user");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResendOtp() {
    setError(null);
    const res = await fetch("/api/auth/signup/resend-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Unable to resend OTP.");
      return;
    }
    toast({
      title: "New OTP sent",
      description: "Check your email (or dev server console) for the new code.",
      variant: "success",
    });
  }

  return (
    <Card className="w-full max-w-lg border-sky-100 shadow-soft">
      <CardContent className="p-7 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-100 text-sky-600">
            <HeartPulse className="h-7 w-7" aria-hidden="true" />
          </div>
          <Badge variant="teal">Patient Registration</Badge>
          <h1 className="font-heading text-2xl font-bold text-slate-900">
            {step === "details" ? "Create Your Swasthya Kavach Account" : "Verify Your Email"}
          </h1>
          <p className="text-sm text-slate-600">
            {step === "details"
              ? "Sign up as a patient. Your account is created only after OTP email verification."
              : "Enter the 6-digit verification code sent to your email."}
          </p>
        </div>

        {step === "details" ? (
          <form onSubmit={handleSendOtp} className="space-y-4">
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
              >
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="signup-name">
                Full Name <span aria-hidden="true">*</span>
              </Label>
              <Input
                id="signup-name"
                name="name"
                autoComplete="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Aarav Sharma"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="signup-email">
                  Email Address <span aria-hidden="true">*</span>
                </Label>
                <Input
                  id="signup-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="aarav@example.com"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="signup-phone">
                  Phone Number <span aria-hidden="true">*</span>
                </Label>
                <Input
                  id="signup-phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 9876543210"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>
                  Gender <span aria-hidden="true">*</span>
                </Label>
                <Select value={gender} onValueChange={setGender}>
                  <SelectTrigger aria-label="Select gender">
                    <SelectValue placeholder="Select gender" />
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
                <Label htmlFor="signup-dob">
                  Date of Birth <span aria-hidden="true">*</span>
                </Label>
                <Input
                  id="signup-dob"
                  name="dob"
                  type="date"
                  required
                  max={new Date().toISOString().split("T")[0]}
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="signup-password">
                  Password <span aria-hidden="true">*</span>
                </Label>
                <div className="relative">
                  <Input
                    id="signup-password"
                    name="password"
                    type={showPwd ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    minLength={8}
                    aria-describedby="pwd-rules"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 8 chars"
                    className="pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    aria-pressed={showPwd}
                    aria-label={showPwd ? "Hide password" : "Show password"}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                  >
                    {showPwd ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="signup-confirm">
                  Confirm Password <span aria-hidden="true">*</span>
                </Label>
                <Input
                  id="signup-confirm"
                  name="confirmPassword"
                  type={showPwd ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                />
              </div>
            </div>
            <p id="pwd-rules" className="text-xs text-slate-500">
              Use at least 8 characters with uppercase, lowercase, and a number.
            </p>

            <Button type="submit" disabled={submitting} className="w-full">
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              {submitting ? "Sending OTP..." : "Send Verification Code"}
            </Button>

            <p className="pt-2 text-center text-xs text-slate-600">
              Already have a patient account?{" "}
              <Link href="/login" className="font-semibold text-sky-700 hover:underline">
                Sign In
              </Link>
            </p>
          </form>
        ) : (
          <OtpVerificationPanel
            email={email}
            onVerify={handleVerifyOtp}
            onResend={handleResendOtp}
            onBack={() => {
              setStep("details");
              setError(null);
            }}
            submitting={submitting}
            error={error}
          />
        )}
      </CardContent>
    </Card>
  );
}
