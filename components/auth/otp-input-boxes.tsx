"use client";

import * as React from "react";
import { Clock, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface OtpVerificationPanelProps {
  email: string;
  onVerify: (otp: string) => Promise<void>;
  onResend: () => Promise<void>;
  onBack?: () => void;
  submitting?: boolean;
  error?: string | null;
}

export function OtpVerificationPanel({
  email,
  onVerify,
  onResend,
  onBack,
  submitting = false,
  error = null,
}: OtpVerificationPanelProps) {
  const [digits, setDigits] = React.useState<string[]>(["", "", "", "", "", ""]);
  const [expirySec, setExpirySec] = React.useState(300);
  const [resendSec, setResendSec] = React.useState(30);
  const [resending, setResending] = React.useState(false);
  const inputRefs = React.useRef<Array<HTMLInputElement | null>>([]);

  React.useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  React.useEffect(() => {
    const timer = setInterval(() => {
      setExpirySec((s) => (s > 0 ? s - 1 : 0));
      setResendSec((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  };

  const handleChange = (index: number, raw: string) => {
    const cleaned = raw.replace(/\D/g, "");
    if (!cleaned) {
      const next = [...digits];
      next[index] = "";
      setDigits(next);
      return;
    }

    if (cleaned.length > 1) {
      const chars = cleaned.slice(0, 6).split("");
      const next = ["", "", "", "", "", ""];
      chars.forEach((c, idx) => {
        next[idx] = c;
      });
      setDigits(next);
      const focusIdx = Math.min(chars.length, 5);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = cleaned;
    setDigits(next);
    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = ["", "", "", "", "", ""];
    pasted.split("").forEach((ch, idx) => {
      next[idx] = ch;
    });
    setDigits(next);
    inputRefs.current[Math.min(pasted.length - 1, 5)]?.focus();
  };

  const otpValue = digits.join("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otpValue.length !== 6) return;
    await onVerify(otpValue);
  };

  const handleResendClick = async () => {
    if (resendSec > 0 || resending) return;
    setResending(true);
    try {
      await onResend();
      setDigits(["", "", "", "", "", ""]);
      setExpirySec(300);
      setResendSec(30);
      inputRefs.current[0]?.focus();
    } finally {
      setResending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="rounded-xl border border-sky-100 bg-sky-50/60 p-4 text-sm text-slate-700">
        We sent a 6-digit verification code to{" "}
        <span className="font-semibold text-slate-900">{email}</span>. Enter it
        below within 5 minutes.
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {error}
        </div>
      )}

      <fieldset className="space-y-3">
        <legend className="text-sm font-medium text-slate-700">
          6-Digit Verification Code
        </legend>
        <div className="grid grid-cols-6 gap-2 sm:gap-3">
          {digits.map((digit, idx) => (
            <input
              key={idx}
              ref={(el) => {
                inputRefs.current[idx] = el;
              }}
              type="text"
              inputMode="numeric"
              autoComplete={idx === 0 ? "one-time-code" : "off"}
              maxLength={6}
              value={digit}
              onChange={(e) => handleChange(idx, e.target.value)}
              onKeyDown={(e) => handleKeyDown(idx, e)}
              onPaste={handlePaste}
              aria-label={`OTP digit ${idx + 1} of 6`}
              className="h-12 sm:h-14 w-full rounded-xl border border-slate-300 bg-white text-center font-heading text-xl font-bold text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:border-sky-500"
            />
          ))}
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <Clock className="h-4 w-4 text-sky-600" aria-hidden="true" />
          {expirySec > 0 ? (
            <>
              Expires in <strong className="text-slate-900">{formatTimer(expirySec)}</strong>
            </>
          ) : (
            <strong className="text-rose-600">Code expired — please resend</strong>
          )}
        </span>

        <button
          type="button"
          onClick={handleResendClick}
          disabled={resendSec > 0 || resending}
          className="inline-flex items-center gap-1 font-semibold text-sky-700 hover:underline disabled:cursor-not-allowed disabled:text-slate-400"
        >
          <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
          {resending
            ? "Sending..."
            : resendSec > 0
              ? `Resend in ${resendSec}s`
              : "Resend OTP"}
        </button>
      </div>

      <div className="space-y-2.5">
        <Button
          type="submit"
          disabled={submitting || otpValue.length !== 6 || expirySec === 0}
          className="w-full"
        >
          {submitting ? "Verifying..." : "Verify & Continue"}
        </Button>

        {onBack && (
          <Button
            type="button"
            variant="ghost"
            onClick={onBack}
            className="w-full"
          >
            Change details
          </Button>
        )}
      </div>
    </form>
  );
}
