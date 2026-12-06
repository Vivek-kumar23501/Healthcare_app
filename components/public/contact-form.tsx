"use client";

import * as React from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";

export function ContactForm() {
  const { toast } = useToast();
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [subject, setSubject] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to send your message.");
        toast({
          title: "Submission failed",
          description: data.error || "Please check your entries.",
          variant: "error",
        });
        return;
      }
      setSuccess(data.message);
      setName("");
      setEmail("");
      setSubject("");
      setMessage("");
      toast({
        title: "Message sent",
        description: "We received your inquiry and will reply soon.",
        variant: "success",
      });
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardContent className="p-6 sm:p-8">
        <h2 className="font-heading text-xl font-semibold text-slate-900">
          Send Us a Message
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Questions about onboarding, appointments, or hospital partnerships?
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              {error}
            </div>
          )}
          {success && (
            <div
              role="status"
              className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
            >
              {success}
            </div>
          )}

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="contact-name">
                Full Name <span aria-hidden="true">*</span>
              </Label>
              <Input
                id="contact-name"
                name="name"
                autoComplete="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Dr. / Mr. / Ms. Full Name"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="contact-email">
                Email Address <span aria-hidden="true">*</span>
              </Label>
              <Input
                id="contact-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="contact-subject">
              Subject <span aria-hidden="true">*</span>
            </Label>
            <Input
              id="contact-subject"
              name="subject"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Hospital onboarding / Patient support"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="contact-message">
              Message <span aria-hidden="true">*</span>
            </Label>
            <Textarea
              id="contact-message"
              name="message"
              required
              minLength={10}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="How can our care team help you?"
            />
          </div>

          <Button type="submit" disabled={submitting} className="w-full sm:w-auto">
            <Send className="h-4 w-4" aria-hidden="true" />
            {submitting ? "Sending..." : "Send Message"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
