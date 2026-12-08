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
  userName: string;
  appointment: {
    _id: string;
    patientId: string;
    patientName: string;
    patientEmail: string;
    doctorId: string;
    doctorName: string;
    specialization: string;
    hospitalName: string;
    date: string;
    slot: string;
    reason: string;
    status: string;
    consultationType: "in-person" | "video" | "audio";
    meetingLink: string;
    participantJoinUrl: string;
    isEmbeddable: boolean;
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
  const [showChat, setShowChat] = React.useState(true);
  const [showHistory, setShowHistory] = React.useState(false);
  const [showRxForm, setShowRxForm] = React.useState(false);

  const [customMeetLink, setCustomMeetLink] = React.useState("");
  const [savingMeetLink, setSavingMeetLink] = React.useState(false);
  const [sendingInvite, setSendingInvite] = React.useState(false);

  const [prescription, setPrescription] =
    React.useState<SavedPrescription | null>(null);

  const chatEndRef = React.useRef<HTMLDivElement | null>(null);
  const initialHydratedRef = React.useRef(false);

  const fetchRoom = React.useCallback(async (silent = false) => {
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
        setCustomMeetLink(json.appointment?.meetingLink || "");
        if (json.role === "doctor") {
          setShowHistory(true);
        }
      }
    } catch {
      if (!silent) setError("Network error loading consultation.");
    } finally {
      if (!silent) setLoading(false);
    }
  }, [appointmentId]);

  React.useEffect(() => {
    fetchRoom(false);
  }, [fetchRoom]);

  // Auto-sync chat, meeting link updates, & prescriptions every 4 seconds via HTTP
  React.useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchRoom(true);
      }
    }, 4000);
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

  async function handleSaveCustomMeetLink(e: React.FormEvent) {
    e.preventDefault();
    const cleanUrl = customMeetLink.trim();
    if (!cleanUrl || !/^https?:\/\/.+/i.test(cleanUrl)) {
      toast({
        title: "Invalid meeting URL",
        description: "Paste a valid https:// Google Meet or meeting link.",
        variant: "error",
      });
      return;
    }
    setSavingMeetLink(true);
    try {
      const res = await fetch(`/api/consultation/${appointmentId}/invite`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ meetingLink: cleanUrl }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Save failed", description: json.error, variant: "error" });
        return;
      }
      toast({
        title: "Meeting link updated & emailed to patient",
        description: json.meetingLink,
        variant: "success",
      });
      await fetchRoom(true);
    } finally {
      setSavingMeetLink(false);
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
        title: "Invitation emailed to patient",
        description: "Patient can join directly from email or their dashboard.",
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
  const activeMeetUrl =
    appointment.participantJoinUrl || appointment.meetingLink;
  const isGoogleMeet = (appointment.meetingLink || "")
    .toLowerCase()
    .includes("meet.google.com");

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
          <Badge variant={appointment.status === "completed" ? "teal" : "success"}>
            {appointment.status === "completed"
              ? "Completed"
              : isGoogleMeet
                ? "Google Meet Ready"
                : "Instant Video/Audio Room"}
          </Badge>

          {activeMeetUrl && (
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  navigator.clipboard.writeText(appointment.meetingLink || activeMeetUrl);
                  toast({
                    title: "Meeting link copied",
                    description: "Shareable with the appointment participant.",
                    variant: "success",
                  });
                }}
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Copy Meet Link</span>
              </Button>

              <Button size="sm" variant="teal" asChild>
                <a
                  href={activeMeetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  Open in New Tab
                </a>
              </Button>
            </>
          )}

          {role === "doctor" && (
            <>
              <Button
                size="sm"
                variant="outline"
                disabled={sendingInvite}
                onClick={handleResendEmailInvite}
              >
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">
                  {sendingInvite ? "Emailing..." : "Email Invite"}
                </span>
              </Button>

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
            </>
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
          {/* Primary Meeting Stage + Doctor Controls / Prescription */}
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
                          Back to Meeting Stage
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
              <div className="space-y-4">
                {/* Embedded MiroTalk Room OR Google Meet Launch Card */}
                {appointment.isEmbeddable && activeMeetUrl ? (
                  <Card className="overflow-hidden border-slate-200 bg-slate-950 shadow-soft">
                    <div className="relative h-[540px] w-full bg-slate-950">
                      <iframe
                        src={activeMeetUrl}
                        title="Swasthya Kavach Live Consultation Room"
                        allow="camera; microphone; display-capture; autoplay; clipboard-write; fullscreen"
                        allowFullScreen
                        className="h-full w-full border-0"
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 px-4 py-3 text-white">
                      <p className="text-xs text-slate-300">
                        {isVideo
                          ? "HD Video & Audio Call powered by MiroTalk P2P (no login required)."
                          : "Audio Consultation Room powered by MiroTalk P2P (no login required)."}
                      </p>
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="border-slate-700 bg-slate-800 text-white hover:bg-slate-700"
                          onClick={() => setShowChat((v) => !v)}
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                          Chat ({messages.length})
                        </Button>
                        {role === "doctor" && (
                          <Button
                            type="button"
                            size="sm"
                            variant="teal"
                            onClick={() => setShowRxForm(true)}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Complete & Write Rx
                          </Button>
                        )}
                      </div>
                    </div>
                  </Card>
                ) : (
                  <Card className="border-sky-200 bg-gradient-to-br from-sky-50 via-white to-teal-50/60 shadow-soft">
                    <CardContent className="p-8 text-center space-y-5">
                      <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-teal-600 text-white shadow-lg">
                        {isVideo ? (
                          <Video className="h-9 w-9" />
                        ) : (
                          <Phone className="h-9 w-9" />
                        )}
                      </div>
                      <div className="space-y-1.5">
                        <Badge variant="teal">
                          {isGoogleMeet ? "Google Meet Session" : "External Meeting Room"}
                        </Badge>
                        <h1 className="font-heading text-2xl font-bold text-slate-900">
                          {role === "doctor"
                            ? `Ready to Meet ${appointment.patientName}`
                            : `Join ${appointment.doctorName} on ${isGoogleMeet ? "Google Meet" : "Video/Audio Call"}`}
                        </h1>
                        <p className="mx-auto max-w-lg text-sm text-slate-600">
                          {isGoogleMeet
                            ? "Google Meet opens cleanly in a dedicated tab for full HD camera & mic support without browser restrictions."
                            : "Click below to join your live consultation room."}
                        </p>
                      </div>

                      {activeMeetUrl && (
                        <div className="flex flex-wrap items-center justify-center gap-3">
                          <Button size="lg" variant="teal" asChild>
                            <a
                              href={activeMeetUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <ExternalLink className="h-4 w-4" />
                              {isGoogleMeet
                                ? "Join Google Meet Now"
                                : "Join Consultation Call"}
                            </a>
                          </Button>
                          <Button
                            size="lg"
                            variant="outline"
                            onClick={() => {
                              navigator.clipboard.writeText(appointment.meetingLink || activeMeetUrl);
                              toast({ title: "Meeting link copied", variant: "success" });
                            }}
                          >
                            <Copy className="h-4 w-4" />
                            Copy Link
                          </Button>
                          {role === "doctor" && (
                            <Button
                              size="lg"
                              variant="secondary"
                              onClick={() => setShowRxForm(true)}
                            >
                              <CheckCircle2 className="h-4 w-4" />
                              Complete & Write Rx
                            </Button>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}

                {/* Doctor Option: Create/Paste Google Meet Link using signed-in email */}
                {role === "doctor" && (
                  <Card className="border-slate-200">
                    <CardContent className="p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-heading text-sm font-semibold text-slate-900">
                            Switch to Your Google Meet Link (Optional)
                          </p>
                          <p className="text-xs text-slate-500">
                            Want to host on Google Meet using your account ({userEmail})? Create a meet, paste its link below, and we will email it directly to {appointment.patientName}.
                          </p>
                        </div>
                        <Button size="sm" variant="outline" asChild>
                          <a
                            href={`https://meet.google.com/new${userEmail ? `?authuser=${encodeURIComponent(userEmail)}` : ""}`}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            Create on Google Meet
                          </a>
                        </Button>
                      </div>

                      <form
                        onSubmit={handleSaveCustomMeetLink}
                        className="flex flex-col sm:flex-row gap-2"
                      >
                        <div className="flex-1">
                          <Label htmlFor="custom-meet-link" className="sr-only">
                            Meeting URL
                          </Label>
                          <Input
                            id="custom-meet-link"
                            value={customMeetLink}
                            onChange={(e) => setCustomMeetLink(e.target.value)}
                            placeholder="https://meet.google.com/xxx-yyyy-zzz"
                          />
                        </div>
                        <Button type="submit" disabled={savingMeetLink}>
                          {savingMeetLink ? "Sending..." : "Save & Email Patient"}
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
                      aria-label="In-call chat message"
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
