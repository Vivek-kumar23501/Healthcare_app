"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound, Mail } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { OtpVerificationPanel } from "@/components/auth/otp-input-boxes";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [step, setStep] = React.useState<"email" | "otp">("email");
  const [email, setEmail] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function requestOtp(e?: React.FormEvent) {
    if (e) e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to send reset code.");
        return;
      }
      toast({
        title: "Verification code sent",
        description: data.message,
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
      const res = await fetch("/api/auth/verify-reset-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid or expired OTP.");
        return;
      }
      toast({
        title: "OTP verified",
        description: "Set your new password below.",
        variant: "success",
      });
      router.push(
        `/reset-password?token=${encodeURIComponent(data.resetToken)}&email=${encodeURIComponent(email)}`
      );
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend() {
    await requestOtp();
  }

  return (
    <Card className="w-full max-w-md border-sky-100 shadow-soft">
      <CardContent className="p-7 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-100 text-sky-600">
            <KeyRound className="h-7 w-7" aria-hidden="true" />
          </div>
          <Badge variant="default">Patient Password Recovery</Badge>
          <h1 className="font-heading text-2xl font-bold text-slate-900">
            {step === "email" ? "Forgot Password?" : "Verify Reset Code"}
          </h1>
          <p className="text-sm text-slate-600">
            {step === "email"
              ? "Enter your registered patient email to receive a 6-digit OTP."
              : "Enter the 6-digit OTP sent to your email."}
          </p>
        </div>

        {step === "email" ? (
          <form onSubmit={requestOtp} className="space-y-4">
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
              >
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="forgot-email">
                Email Address <span aria-hidden="true">*</span>
              </Label>
              <Input
                id="forgot-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="patient@example.com"
              />
            </div>

            <Button type="submit" disabled={submitting} className="w-full">
              <Mail className="h-4 w-4" aria-hidden="true" />
              {submitting ? "Sending OTP..." : "Send 6-Digit OTP"}
            </Button>

            <p className="pt-2 text-center text-xs text-slate-600">
              Remembered your password?{" "}
              <Link href="/login" className="font-semibold text-sky-700 hover:underline">
                Back to Patient Login
              </Link>
            </p>
          </form>
        ) : (
          <OtpVerificationPanel
            email={email}
            onVerify={handleVerifyOtp}
            onResend={handleResend}
            onBack={() => {
              setStep("email");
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
