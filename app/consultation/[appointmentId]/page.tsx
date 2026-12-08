"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Copy,
  ExternalLink,
  Mail,
  MessageSquare,
  PanelRightClose,
  PanelRightOpen,
  Phone,
  Send,
  ShieldAlert,
  Video,
} from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import {
  PrescriptionForm,
  type SavedPrescription,
} from "@/components/consultation/prescription-form";
import { PrescriptionViewer } from "@/components/consultation/prescription-viewer";
import { PatientHistoryPanel } from "@/components/consultation/patient-history-panel";

interface ChatMsg {
  _id: string;
  senderId: string;
  senderRole: string;
  senderName: string;
  text: string;
  createdAt: string;
}

interface ConsultationData {
  role: "user" | "doctor";
  userEmail: string;
  appointment: {
    _id: string;
    patientId: string;
    patientName: string;
    patientEmail: string;
    doctorId: string;
    doctorName: string;
    doctorEmail: string;
    specialization: string;
    hospitalName: string;
    date: string;
    slot: string;
    reason: string;
    status: string;
    consultationType: "in-person" | "video" | "audio";
    meetingLink: string;
    callStatus: string;
    callDuration: number;
  };
  messages: ChatMsg[];
  prescription: SavedPrescription | null;
}

export default function ConsultationRoomPage() {
  const params = useParams<{ appointmentId: string }>();
  const appointmentId = params.appointmentId;
  const { toast } = useToast();

  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [data, setData] = React.useState<ConsultationData | null>(null);

  const [messages, setMessages] = React.useState<ChatMsg[]>([]);
  const [chatInput, setChatInput] = React.useState("");
  const [sendingChat, setSendingChat] = React.useState(false);
  const showChat = true;
  const [showHistory, setShowHistory] = React.useState(false);
  const [showRxForm, setShowRxForm] = React.useState(false);

  const [meetLinkInput, setMeetLinkInput] = React.useState("");
  const [savingMeet, setSavingMeet] = React.useState(false);
  const [sendingInvite, setSendingInvite] = React.useState(false);

  const [prescription, setPrescription] =
    React.useState<SavedPrescription | null>(null);

  const chatEndRef = React.useRef<HTMLDivElement | null>(null);
  const initialHydratedRef = React.useRef(false);

  const fetchRoom = React.useCallback(
    async (silent = false) => {
      if (!appointmentId) return;
      if (!silent) setLoading(true);
      try {
        const res = await fetch(`/api/consultation/${appointmentId}`, {
          cache: "no-store",
        });
        const json = await res.json();
        if (!res.ok) {
          if (!silent) setError(json.error || "Unable to open consultation.");
          return;
        }
        setData(json);
        setMessages(json.messages || []);
        setPrescription(json.prescription || null);
        if (!initialHydratedRef.current) {
          initialHydratedRef.current = true;
          setMeetLinkInput(json.appointment?.meetingLink || "");
          if (json.role === "doctor") {
            setShowHistory(true);
          }
        }
      } catch {
        if (!silent) setError("Network error loading consultation.");
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [appointmentId]
  );

  React.useEffect(() => {
    fetchRoom(false);
  }, [fetchRoom]);

  React.useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchRoom(true);
      }
    }, 3500);
    return () => clearInterval(timer);
  }, [fetchRoom]);

  React.useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  async function handleSendChat(e: React.FormEvent) {
    e.preventDefault();
    const clean = chatInput.trim();
    if (!clean || sendingChat) return;
    setSendingChat(true);
    try {
      const res = await fetch(`/api/consultation/${appointmentId}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: clean }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Message failed", description: json.error, variant: "error" });
        return;
      }
      setMessages((prev) => [...prev, json.message]);
      setChatInput("");
    } finally {
      setSendingChat(false);
    }
  }

  async function handleSaveAndEmailMeetLink(e: React.FormEvent) {
    e.preventDefault();
    const clean = meetLinkInput.trim();
    if (!clean || !/^https?:\/\/.+/i.test(clean)) {
      toast({
        title: "Enter a valid Google Meet link",
        description: "Example: https://meet.google.com/xxx-yyyy-zzz",
        variant: "error",
      });
      return;
    }
    setSavingMeet(true);
    try {
      const res = await fetch(`/api/consultation/${appointmentId}/invite`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ meetingLink: clean }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Invite failed", description: json.error, variant: "error" });
        return;
      }
      toast({
        title: json.emailSent
          ? "Google Meet invite emailed to patient!"
          : "Google Meet link saved & patient notified",
        description: json.emailSent
          ? "Click Join Google Meet Now to enter the call."
          : "Configure SMTP env vars to deliver email automatically.",
        variant: "success",
      });
      await fetchRoom(true);
    } finally {
      setSavingMeet(false);
    }
  }

  async function handleResendEmailInvite() {
    setSendingInvite(true);
    try {
      const res = await fetch(`/api/consultation/${appointmentId}/invite`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Invite failed", description: json.error, variant: "error" });
        return;
      }
      toast({
        title: json.emailSent
          ? "Google Meet invite emailed to patient"
          : "Patient notified in portal",
        variant: "success",
      });
    } finally {
      setSendingInvite(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 p-6 space-y-4">
        <Skeleton className="h-14 w-full rounded-2xl" />
        <Skeleton className="h-[70vh] w-full rounded-2xl" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center space-y-4">
            <ShieldAlert className="mx-auto h-10 w-10 text-rose-500" />
            <h1 className="font-heading text-xl font-bold text-slate-900">
              Access Denied or Unavailable
            </h1>
            <p className="text-sm text-slate-600">{error}</p>
            <Button asChild>
              <Link href="/dashboard">Return to Dashboard</Link>
            </Button>
          </CardContent>
        </Card>
      </main>
    );
  }

  const { appointment, role, userEmail } = data;
  const isVideo = appointment.consultationType === "video";
  const dashboardHref =
    role === "doctor" ? "/dashboard/doctor" : "/dashboard/user";
  const createMeetUrl = `https://meet.google.com/new${
    (userEmail || appointment.doctorEmail)
      ? `?authuser=${encodeURIComponent(userEmail || appointment.doctorEmail)}`
      : ""
  }`;
  const meetUrl = appointment.meetingLink;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      {/* Top Call Header */}
      <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <BrandLogo href={dashboardHref} size="sm" />
          <div className="hidden sm:block h-6 w-px bg-slate-200" />
          <div>
            <p className="font-heading text-sm font-semibold text-slate-900">
              {role === "doctor"
                ? `Consultation with ${appointment.patientName}`
                : `Consultation with ${appointment.doctorName}`}
            </p>
            <p className="text-xs text-slate-500">
              {appointment.specialization} · {appointment.date} {appointment.slot}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant={
              appointment.status === "completed"
                ? "teal"
                : meetUrl
                  ? "success"
                  : "warning"
            }
          >
            {appointment.status === "completed"
              ? "Completed"
              : meetUrl
                ? "Google Meet Ready"
                : "Awaiting Google Meet Link"}
          </Badge>

          {meetUrl && (
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  navigator.clipboard.writeText(meetUrl);
                  toast({
                    title: "Google Meet link copied",
                    description: meetUrl,
                    variant: "success",
                  });
                }}
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Copy Meet Link</span>
              </Button>

              <Button size="sm" variant="teal" asChild>
                <a href={meetUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  Join Google Meet
                </a>
              </Button>
            </>
          )}

          {role === "doctor" && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowHistory((v) => !v)}
            >
              {showHistory ? (
                <PanelRightClose className="h-4 w-4" />
              ) : (
                <PanelRightOpen className="h-4 w-4" />
              )}
              <span className="hidden sm:inline">Patient History</span>
            </Button>
          )}

          <Button size="sm" variant="ghost" asChild>
            <Link href={dashboardHref}>
              <ArrowLeft className="h-4 w-4" />
              Dashboard
            </Link>
          </Button>
        </div>
      </header>

      <main className="flex-1 p-4 sm:p-6">
        <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-12">
          {/* Primary Google Meet Stage & Prescription */}
          <div
            className={
              showHistory && role === "doctor"
                ? "lg:col-span-8 space-y-6"
                : showChat
                  ? "lg:col-span-8 space-y-6"
                  : "lg:col-span-12 space-y-6"
            }
          >
            {appointment.status === "completed" || showRxForm ? (
              <div className="space-y-6">
                <Card className="border-sky-100">
                  <CardContent className="p-6 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <Badge variant="teal">{appointment.status}</Badge>
                      <h2 className="mt-2 font-heading text-2xl font-bold text-slate-900">
                        {appointment.status === "completed"
                          ? "Consultation Completed"
                          : "Write Consultation Prescription"}
                      </h2>
                      <p className="text-sm text-slate-600">
                        {appointment.date} · {appointment.slot} ·{" "}
                        {appointment.hospitalName}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {appointment.status !== "completed" && (
                        <Button
                          variant="outline"
                          onClick={() => setShowRxForm(false)}
                        >
                          Back to Google Meet Card
                        </Button>
                      )}
                      <Button variant="outline" asChild>
                        <Link href={dashboardHref}>Back to Dashboard</Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {role === "doctor" ? (
                  <PrescriptionForm
                    appointmentId={appointment._id}
                    patientName={appointment.patientName}
                    initial={prescription}
                    onSaved={(rx) => {
                      setPrescription(rx);
                      fetchRoom(true);
                    }}
                  />
                ) : prescription ? (
                  <PrescriptionViewer
                    prescription={prescription}
                    doctorName={appointment.doctorName}
                    hospitalName={appointment.hospitalName}
                    date={appointment.date}
                  />
                ) : (
                  <Card>
                    <CardContent className="p-6 text-sm text-slate-600">
                      Your doctor may attach a digital prescription shortly. It
                      will appear here and in your{" "}
                      <Link
                        href="/dashboard/user?tab=appointments"
                        className="font-semibold text-sky-700 hover:underline"
                      >
                        My Appointments
                      </Link>{" "}
                      tab.
                    </CardContent>
                  </Card>
                )}
              </div>
            ) : (
              <div className="space-y-5">
                <Card className="border-sky-200 bg-gradient-to-br from-sky-50 via-white to-teal-50/70 shadow-soft">
                  <CardContent className="p-8 text-center space-y-5">
                    <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-teal-600 text-white shadow-lg">
                      {isVideo ? (
                        <Video className="h-9 w-9" />
                      ) : (
                        <Phone className="h-9 w-9" />
                      )}
                    </div>

                    {meetUrl ? (
                      <>
                        <div className="space-y-1.5">
                          <Badge variant="success">Google Meet Invitation Active</Badge>
                          <h1 className="font-heading text-2xl font-bold text-slate-900">
                            {role === "doctor"
                              ? `Meet with ${appointment.patientName} on Google Meet`
                              : `Join ${appointment.doctorName} on Google Meet`}
                          </h1>
                          <p className="mx-auto max-w-lg text-sm text-slate-600">
                            {role === "doctor"
                              ? `This Google Meet link has been shared with ${appointment.patientName} (${appointment.patientEmail}). Click below to join.`
                              : `Click below to open Google Meet and connect with ${appointment.doctorName} directly.`}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-center gap-3">
                          <Button size="lg" variant="teal" asChild>
                            <a
                              href={meetUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <ExternalLink className="h-4 w-4" />
                              Join Google Meet Now
                            </a>
                          </Button>

                          <Button
                            size="lg"
                            variant="outline"
                            onClick={() => {
                              navigator.clipboard.writeText(meetUrl);
                              toast({
                                title: "Google Meet link copied",
                                variant: "success",
                              });
                            }}
                          >
                            <Copy className="h-4 w-4" />
                            Copy Link
                          </Button>

                          {role === "doctor" && (
                            <>
                              <Button
                                size="lg"
                                variant="outline"
                                disabled={sendingInvite}
                                onClick={handleResendEmailInvite}
                              >
                                <Mail className="h-4 w-4" />
                                {sendingInvite ? "Emailing..." : "Resend Email"}
                              </Button>

                              <Button
                                size="lg"
                                variant="secondary"
                                onClick={() => setShowRxForm(true)}
                              >
                                <CheckCircle2 className="h-4 w-4" />
                                Complete & Write Rx
                              </Button>
                            </>
                          )}
                        </div>
                      </>
                    ) : (
                      <div className="space-y-3">
                        <Badge variant="warning">Pending Google Meet Link</Badge>
                        <h1 className="font-heading text-2xl font-bold text-slate-900">
                          {role === "doctor"
                            ? "Create & Email Your Google Meet Link"
                            : `Waiting for ${appointment.doctorName}'s Google Meet Link`}
                        </h1>
                        <p className="mx-auto max-w-lg text-sm text-slate-600">
                          {role === "doctor"
                            ? `Step 1: Click "Create Google Meet (${userEmail})" below. Step 2: Paste the Google Meet link and click "Email Patient & Save".`
                            : "Your doctor is generating the Google Meet invitation link. This page checks automatically every few seconds."}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {role === "doctor" && (
                  <Card className="border-slate-200">
                    <CardContent className="p-6 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="font-heading text-sm font-semibold text-slate-900">
                            Create Google Meet with Your Registered Account ({userEmail})
                          </p>
                          <p className="text-xs text-slate-500">
                            Opens Google Meet signed in with your doctor email. Copy the meeting URL and send it to {appointment.patientEmail || appointment.patientName}.
                          </p>
                        </div>
                        <Button variant="teal" size="sm" asChild>
                          <a
                            href={createMeetUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            Create Google Meet Link
                          </a>
                        </Button>
                      </div>

                      <form
                        onSubmit={handleSaveAndEmailMeetLink}
                        className="flex flex-col sm:flex-row gap-2.5"
                      >
                        <div className="flex-1">
                          <Label htmlFor="google-meet-url" className="sr-only">
                            Google Meet Link
                          </Label>
                          <Input
                            id="google-meet-url"
                            value={meetLinkInput}
                            onChange={(e) => setMeetLinkInput(e.target.value)}
                            placeholder="Paste Google Meet link here (e.g., https://meet.google.com/xxx-yyyy-zzz)"
                            required
                          />
                        </div>
                        <Button type="submit" disabled={savingMeet}>
                          <Mail className="h-4 w-4" />
                          {savingMeet ? "Sending..." : "Save & Email Patient"}
                        </Button>
                      </form>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </div>

          {/* Right Side Panels: In-Call Chat & Collapsible Patient History (Doctor only) */}
          {(showChat || (showHistory && role === "doctor")) && (
            <div className="lg:col-span-4 space-y-6">
              {showHistory && role === "doctor" && (
                <Card className="border-sky-100 max-h-[540px] overflow-y-auto">
                  <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-3.5">
                    <div className="flex items-center gap-2 font-heading text-sm font-semibold text-slate-900">
                      <ClipboardList className="h-4 w-4 text-teal-600" />
                      Patient Medical History
                    </div>
                  </div>
                  <CardContent className="p-4">
                    <PatientHistoryPanel
                      patientId={appointment.patientId}
                      appointmentId={appointment._id}
                    />
                  </CardContent>
                </Card>
              )}

              {showChat && (
                <Card className="flex h-[420px] flex-col border-slate-200">
                  <div className="border-b border-slate-100 px-5 py-3.5 font-heading text-sm font-semibold text-slate-900 flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-sky-600" />
                    Consultation Notes & Chat
                  </div>
                  <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-slate-50/60">
                    {messages.length === 0 ? (
                      <p className="text-center text-xs text-slate-400 pt-10">
                        No messages yet. Share notes or questions here.
                      </p>
                    ) : (
                      messages.map((m) => {
                        const mine = m.senderRole === role;
                        return (
                          <div
                            key={m._id}
                            className={`flex flex-col ${mine ? "items-end" : "items-start"}`}
                          >
                            <span className="text-[10px] text-slate-500 px-1">
                              {m.senderName}
                            </span>
                            <div
                              className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs ${
                                mine
                                  ? "bg-sky-600 text-white"
                                  : "bg-white border border-slate-200 text-slate-800"
                              }`}
                            >
                              {m.text}
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={chatEndRef} />
                  </div>
                  <form
                    onSubmit={handleSendChat}
                    className="flex items-center gap-2 border-t border-slate-100 p-3 bg-white"
                  >
                    <Input
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Type a message..."
                      aria-label="Consultation chat message"
                    />
                    <Button
                      type="submit"
                      size="icon"
                      disabled={sendingChat}
                      aria-label="Send message"
                    >
                      <Send className="h-4 w-4" />
                    </Button>
                  </form>
                </Card>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
