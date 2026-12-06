"use client";

import * as React from "react";
import { Eye, EyeOff, KeyRound, ShieldAlert } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toast";

interface ChangePasswordCardProps {
  forced?: boolean;
  onSuccess?: () => void;
}

export function ChangePasswordCard({
  forced = false,
  onSuccess,
}: ChangePasswordCardProps) {
  const { toast } = useToast();
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [showPwd, setShowPwd] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to change password.");
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast({
        title: "Password updated",
        description: forced
          ? "Security check complete. Your dashboard is now unlocked."
          : "Your password has been updated.",
        variant: "success",
      });
      onSuccess?.();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className={forced ? "mx-auto max-w-lg border-amber-200 shadow-soft" : "max-w-xl"}>
      <CardHeader>
        {forced && (
          <div className="mb-2 inline-flex w-fit items-center gap-2 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            First Login Security Requirement
          </div>
        )}
        <CardTitle>
          {forced ? "Change Your Temporary Password" : "Change Password"}
        </CardTitle>
        <CardDescription>
          {forced
            ? "For security, you must replace your temporary password before accessing your clinical portal."
            : "Update your account password. Use at least 8 characters with uppercase, lowercase, and numbers."}
        </CardDescription>
      </CardHeader>
      <CardContent>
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
            <Label htmlFor="cp-current">
              Current Password <span aria-hidden="true">*</span>
            </Label>
            <div className="relative">
              <Input
                id="cp-current"
                type={showPwd ? "text" : "password"}
                autoComplete="current-password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                aria-pressed={showPwd}
                aria-label={showPwd ? "Hide passwords" : "Show passwords"}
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
            <Label htmlFor="cp-new">
              New Password <span aria-hidden="true">*</span>
            </Label>
            <Input
              id="cp-new"
              type={showPwd ? "text" : "password"}
              autoComplete="new-password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cp-confirm">
              Confirm New Password <span aria-hidden="true">*</span>
            </Label>
            <Input
              id="cp-confirm"
              type={showPwd ? "text" : "password"}
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>

          <Button type="submit" disabled={submitting}>
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            {submitting ? "Updating..." : "Update Password"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
