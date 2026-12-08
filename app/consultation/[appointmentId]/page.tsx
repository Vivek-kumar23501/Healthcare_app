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
  Send,
  ShieldAlert,
} from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
  vdoUrl: string;
  appointment: {
    _id: string;
    patientId: string;
    patientName: string;
    doctorId: string;
    doctorName: string;
    specialization: string;
    hospitalName: string;
    date: string;
    slot: string;
    reason: string;
    status: string;
    consultationType: "in-person" | "video" | "audio";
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
  const [showChat, setShowChat] = React.useState(true);
  const [showHistory, setShowHistory] = React.useState(false);
  const [showRxForm, setShowRxForm] = React.useState(false);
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
          ? "Call link emailed to patient"
          : "Patient notified in portal",
        description: "Patient can join directly with camera/mic.",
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

  const { appointment, role, vdoUrl } = data;
  const isVideo = appointment.consultationType === "video";
  const dashboardHref =
    role === "doctor" ? "/dashboard/doctor" : "/dashboard/user";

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
              : isVideo
                ? "Direct Video Room Ready"
                : "Direct Audio Room Ready"}
          </Badge>

          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              const url = `${window.location.origin}/consultation/${appointment._id}`;
              navigator.clipboard.writeText(url);
              toast({
                title: "Call link copied",
                description: "Share with the participant to join directly.",
                variant: "success",
              });
            }}
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Copy Link</span>
          </Button>

          <Button size="sm" variant="teal" asChild>
            <a href={vdoUrl} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              Open Full Screen
            </a>
          </Button>

          {role === "doctor" && appointment.status !== "completed" && (
            <Button
              size="sm"
              variant="outline"
              disabled={sendingInvite}
              onClick={handleResendEmailInvite}
            >
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">
                {sendingInvite ? "Sending..." : "Email Invite"}
              </span>
            </Button>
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
          {/* Primary Video / Audio Stage or Prescription */}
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
                          Back to Camera Room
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
              <Card className="overflow-hidden border-slate-200 bg-slate-950 shadow-soft">
                <div className="relative h-[560px] w-full bg-slate-950">
                  <iframe
                    src={vdoUrl}
                    title="Swasthya Kavach Live Camera & Audio Room"
                    allow="autoplay; camera; microphone; fullscreen; picture-in-picture; display-capture; web-share"
                    allowFullScreen
                    className="h-full w-full border-0"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 px-4 py-3 text-white">
                  <p className="text-xs text-slate-300">
                    Allow camera & mic permissions when prompted — both sides connect automatically without login.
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
                    In-Call Chat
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
