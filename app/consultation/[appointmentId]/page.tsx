"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ClipboardList,
  Copy,
  MessageSquare,
  Mic,
  MicOff,
  PanelRightClose,
  PanelRightOpen,
  Phone,
  PhoneOff,
  Send,
  ShieldAlert,
  Video,
  VideoOff,
} from "lucide-react";
import { useSocket } from "@/components/providers/socket-provider";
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
  iceServers: RTCIceServer[];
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

type ConnState =
  | "initializing"
  | "ringing"
  | "connecting"
  | "connected"
  | "reconnecting"
  | "ended";

export default function ConsultationRoomPage() {
  const params = useParams<{ appointmentId: string }>();
  const searchParams = useSearchParams();
  const appointmentId = params.appointmentId;
  const shouldAutoStart = searchParams.get("start") === "1";
  const shouldAutoAccept = searchParams.get("incoming") === "1";

  const { socket, connected } = useSocket();
  const { toast } = useToast();

  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [data, setData] = React.useState<ConsultationData | null>(null);

  const [connState, setConnState] = React.useState<ConnState>("initializing");
  const [mediaError, setMediaError] = React.useState<string | null>(null);
  const [micMuted, setMicMuted] = React.useState(false);
  const [camOff, setCamOff] = React.useState(false);
  const [elapsedSec, setElapsedSec] = React.useState(0);
  const elapsedSecRef = React.useRef(0);
  elapsedSecRef.current = elapsedSec;

  const [messages, setMessages] = React.useState<ChatMsg[]>([]);
  const [chatInput, setChatInput] = React.useState("");
  const [showChat, setShowChat] = React.useState(true);
  const [showHistory, setShowHistory] = React.useState(false);

  const [prescription, setPrescription] =
    React.useState<SavedPrescription | null>(null);
  const [callEndedSummary, setCallEndedSummary] = React.useState<{
    duration: number;
    status: string;
  } | null>(null);

  const localVideoRef = React.useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = React.useRef<HTMLVideoElement | null>(null);
  const remoteAudioRef = React.useRef<HTMLAudioElement | null>(null);
  const pcRef = React.useRef<RTCPeerConnection | null>(null);
  const localStreamRef = React.useRef<MediaStream | null>(null);
  const pendingCandidatesRef = React.useRef<RTCIceCandidateInit[]>([]);
  const chatEndRef = React.useRef<HTMLDivElement | null>(null);
  const startedRef = React.useRef(false);
  const acceptedRef = React.useRef(false);

  // Load consultation metadata
  React.useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const res = await fetch(`/api/consultation/${appointmentId}`, {
          cache: "no-store",
        });
        const json = await res.json();
        if (!res.ok) {
          if (active) setError(json.error || "Unable to open consultation.");
          return;
        }
        if (!active) return;
        setData(json);
        setMessages(json.messages || []);
        setPrescription(json.prescription || null);
        if (json.role === "doctor") {
          setShowHistory(true);
        }
      } catch {
        if (active) setError("Network error loading consultation.");
      } finally {
        if (active) setLoading(false);
      }
    }
    if (appointmentId) load();
    return () => {
      active = false;
    };
  }, [appointmentId]);

  // Timer while connected
  React.useEffect(() => {
    if (connState !== "connected") return;
    const t = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [connState]);

  React.useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const stopMediaAndPeer = React.useCallback(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
  }, []);

  const ensureLocalMedia = React.useCallback(
    async (isVideo: boolean): Promise<MediaStream | null> => {
      if (localStreamRef.current) return localStreamRef.current;
      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices?.getUserMedia
      ) {
        setMediaError(
          "Your browser does not support camera/microphone access here. Use HTTPS or localhost."
        );
        return null;
      }

      try {
        setMediaError(null);
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: isVideo ? { width: { ideal: 1280 }, height: { ideal: 720 } } : false,
        });
        localStreamRef.current = stream;
        if (localVideoRef.current && isVideo) {
          localVideoRef.current.srcObject = stream;
        }
        return stream;
      } catch (err: unknown) {
        const name = (err as { name?: string })?.name || "";
        if (name === "NotAllowedError" || name === "PermissionDeniedError") {
          setMediaError(
            "Camera/microphone permission was denied. Please allow access in browser site settings and click Retry."
          );
        } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
          setMediaError(
            "No camera or microphone was detected on this device. Connect a device and click Retry."
          );
        } else {
          setMediaError(
            "Unable to access camera/microphone. Check permissions or close other apps using your camera."
          );
        }
        return null;
      }
    },
    []
  );

  const createPeerConnection = React.useCallback(
    async (iceServers: RTCIceServer[], isVideo: boolean) => {
      if (pcRef.current) {
        pcRef.current.close();
      }
      const pc = new RTCPeerConnection({ iceServers });
      pcRef.current = pc;

      const stream = await ensureLocalMedia(isVideo);
      if (stream) {
        stream.getTracks().forEach((track) => pc.addTrack(track, stream));
      }

      pc.ontrack = (event) => {
        const [remoteStream] = event.streams;
        if (!remoteStream) return;
        if (isVideo && remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = remoteStream;
        }
        if (remoteAudioRef.current) {
          remoteAudioRef.current.srcObject = remoteStream;
        }
      };

      pc.onicecandidate = (event) => {
        if (event.candidate && socket) {
          socket.emit("call:ice-candidate", {
            appointmentId,
            candidate: event.candidate.toJSON(),
          });
        }
      };

      pc.oniceconnectionstatechange = () => {
        const st = pc.iceConnectionState;
        if (st === "connected" || st === "completed") {
          setConnState("connected");
        } else if (st === "disconnected") {
          setConnState("reconnecting");
        } else if (st === "checking") {
          setConnState("connecting");
        }
      };

      return pc;
    },
    [appointmentId, ensureLocalMedia, socket]
  );

  const makingOfferRef = React.useRef(false);

  const initiateOffer = React.useCallback(async () => {
    if (!data || !socket || makingOfferRef.current) return;
    makingOfferRef.current = true;
    try {
      const isVideo = data.appointment.consultationType === "video";
      setConnState("connecting");
      const pc = await createPeerConnection(data.iceServers, isVideo);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      socket.emit("call:offer", { appointmentId, sdp: offer });
    } finally {
      makingOfferRef.current = false;
    }
  }, [appointmentId, createPeerConnection, data, socket]);

  // Socket signaling lifecycle
  React.useEffect(() => {
    if (!socket || !data || !connected) return;
    const isVideo = data.appointment.consultationType === "video";

    ensureLocalMedia(isVideo).then(() => {
      socket.emit("call:join", { appointmentId });

      if (data.role === "doctor" && shouldAutoStart && !startedRef.current) {
        startedRef.current = true;
        setConnState("ringing");
        socket.emit("call:start", { appointmentId });
      } else if (data.role === "user" && shouldAutoAccept && !acceptedRef.current) {
        acceptedRef.current = true;
        setConnState("connecting");
        socket.emit("call:accept", { appointmentId });
      } else {
        setConnState("connecting");
      }
    });

    const onRoomState = ({ peerPresent }: { peerPresent: boolean }) => {
      if (peerPresent && data.role === "doctor") {
        initiateOffer();
      }
    };

    const onPeerJoined = () => {
      if (data.role === "doctor") {
        initiateOffer();
      }
    };

    const onAccepted = () => {
      if (data.role === "doctor") {
        toast({ title: "Patient joined the call", variant: "success" });
        initiateOffer();
      }
    };

    const onOffer = async ({ sdp }: { sdp: RTCSessionDescriptionInit }) => {
      setConnState("connecting");
      const pc = await createPeerConnection(data.iceServers, isVideo);
      await pc.setRemoteDescription(new RTCSessionDescription(sdp));
      for (const cand of pendingCandidatesRef.current) {
        await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
      }
      pendingCandidatesRef.current = [];

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit("call:answer", { appointmentId, sdp: answer });
    };

    const onAnswer = async ({ sdp }: { sdp: RTCSessionDescriptionInit }) => {
      const pc = pcRef.current;
      if (!pc) return;
      await pc.setRemoteDescription(new RTCSessionDescription(sdp));
      for (const cand of pendingCandidatesRef.current) {
        await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
      }
      pendingCandidatesRef.current = [];
    };

    const onIce = async ({
      candidate,
    }: {
      candidate: RTCIceCandidateInit;
    }) => {
      const pc = pcRef.current;
      if (pc && pc.remoteDescription) {
        await pc.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
      } else {
        pendingCandidatesRef.current.push(candidate);
      }
    };

    const onDeclined = () => {
      stopMediaAndPeer();
      setConnState("ended");
      setCallEndedSummary({ duration: 0, status: "declined" });
      toast({ title: "Patient declined the call", variant: "error" });
    };

    const onMissed = () => {
      stopMediaAndPeer();
      setConnState("ended");
      setCallEndedSummary({ duration: 0, status: "missed" });
      toast({ title: "No answer (call missed)", variant: "error" });
    };

    const onEnded = (payload: { duration?: number; callStatus?: string }) => {
      stopMediaAndPeer();
      setConnState("ended");
      setCallEndedSummary({
        duration: payload.duration ?? elapsedSecRef.current,
        status: payload.callStatus || "completed",
      });
    };

    const onCallError = (payload: { message: string }) => {
      toast({ title: "Call Notice", description: payload.message, variant: "error" });
    };

    const onChatMessage = (msg: ChatMsg) => {
      setMessages((prev) =>
        prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]
      );
    };

    const onPrescriptionUpdated = async (payload: {
      appointmentId: string;
      prescriptionId?: string;
    }) => {
      if (payload.appointmentId === appointmentId && payload.prescriptionId) {
        const rxRes = await fetch(
          `/api/consultation/${appointmentId}/prescription`
        );
        if (rxRes.ok) {
          const rxJson = await rxRes.json();
          if (rxJson.prescription) setPrescription(rxJson.prescription);
        }
      }
    };

    socket.on("call:room-state", onRoomState);
    socket.on("call:peer-joined", onPeerJoined);
    socket.on("call:accepted", onAccepted);
    socket.on("call:offer", onOffer);
    socket.on("call:answer", onAnswer);
    socket.on("call:ice-candidate", onIce);
    socket.on("call:declined", onDeclined);
    socket.on("call:missed", onMissed);
    socket.on("call:ended", onEnded);
    socket.on("call:error", onCallError);
    socket.on("chat:message", onChatMessage);
    socket.on("appointment:updated", onPrescriptionUpdated);

    return () => {
      socket.off("call:room-state", onRoomState);
      socket.off("call:peer-joined", onPeerJoined);
      socket.off("call:accepted", onAccepted);
      socket.off("call:offer", onOffer);
      socket.off("call:answer", onAnswer);
      socket.off("call:ice-candidate", onIce);
      socket.off("call:declined", onDeclined);
      socket.off("call:missed", onMissed);
      socket.off("call:ended", onEnded);
      socket.off("call:error", onCallError);
      socket.off("chat:message", onChatMessage);
      socket.off("appointment:updated", onPrescriptionUpdated);
    };
  }, [
    appointmentId,
    connected,
    createPeerConnection,
    data,
    ensureLocalMedia,
    initiateOffer,
    shouldAutoAccept,
    shouldAutoStart,
    socket,
    stopMediaAndPeer,
    toast,
  ]);

  React.useEffect(() => {
    return () => {
      stopMediaAndPeer();
    };
  }, [stopMediaAndPeer]);

  function toggleMic() {
    const stream = localStreamRef.current;
    if (!stream) return;
    const next = !micMuted;
    stream.getAudioTracks().forEach((t) => {
      t.enabled = !next;
    });
    setMicMuted(next);
  }

  function toggleCam() {
    const stream = localStreamRef.current;
    if (!stream) return;
    const next = !camOff;
    stream.getVideoTracks().forEach((t) => {
      t.enabled = !next;
    });
    setCamOff(next);
  }

  function handleEndCall() {
    socket?.emit("call:end", { appointmentId });
    stopMediaAndPeer();
    setConnState("ended");
    setCallEndedSummary({ duration: elapsedSec, status: "completed" });
  }

  function handleSendChat(e: React.FormEvent) {
    e.preventDefault();
    const clean = chatInput.trim();
    if (!clean || !socket) return;
    socket.emit("chat:send", { appointmentId, text: clean });
    setChatInput("");
  }

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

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

  const { appointment, role } = data;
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

        <div className="flex items-center gap-2.5">
          <Badge
            variant={
              connState === "connected"
                ? "success"
                : connState === "reconnecting"
                  ? "warning"
                  : connState === "ended"
                    ? "neutral"
                    : "default"
            }
          >
            {connState === "ringing"
              ? "Ringing patient..."
              : connState === "connected"
                ? `Connected · ${formatTimer(elapsedSec)}`
                : connState === "reconnecting"
                  ? "Reconnecting..."
                  : connState === "ended"
                    ? "Call Ended"
                    : "Connecting..."}
          </Badge>

          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              const url = `${window.location.origin}/consultation/${appointment._id}`;
              navigator.clipboard.writeText(url);
              toast({
                title: "Consultation link copied",
                description: "Shareable with the appointment participant.",
                variant: "success",
              });
            }}
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Copy Meet Link</span>
          </Button>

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
          {/* Primary Video / Audio Stage or Post-Call Summary */}
          <div
            className={
              showHistory && role === "doctor"
                ? "lg:col-span-8 space-y-6"
                : showChat
                  ? "lg:col-span-8 space-y-6"
                  : "lg:col-span-12 space-y-6"
            }
          >
            {mediaError && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
              >
                <span>{mediaError}</span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => ensureLocalMedia(isVideo)}
                >
                  Retry Media
                </Button>
              </div>
            )}

            {connState === "ended" ? (
              <div className="space-y-6">
                <Card className="border-sky-100">
                  <CardContent className="p-6 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <Badge variant="teal">
                        {callEndedSummary?.status || "completed"}
                      </Badge>
                      <h2 className="mt-2 font-heading text-2xl font-bold text-slate-900">
                        Consultation Session Ended
                      </h2>
                      <p className="text-sm text-slate-600">
                        Call duration:{" "}
                        <strong>
                          {formatTimer(callEndedSummary?.duration ?? elapsedSec)}
                        </strong>
                      </p>
                    </div>
                    <Button variant="outline" asChild>
                      <Link href={dashboardHref}>Back to Dashboard</Link>
                    </Button>
                  </CardContent>
                </Card>

                {role === "doctor" ? (
                  <PrescriptionForm
                    appointmentId={appointment._id}
                    patientName={appointment.patientName}
                    initial={prescription}
                    onSaved={(rx) => setPrescription(rx)}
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
              <Card className="overflow-hidden border-slate-200 bg-slate-900 text-white shadow-soft">
                <div className="relative aspect-video w-full bg-slate-950 flex items-center justify-center">
                  {/* Remote Audio element always mounted */}
                  <audio ref={remoteAudioRef} autoPlay playsInline />

                  {isVideo ? (
                    <video
                      ref={remoteVideoRef}
                      autoPlay
                      playsInline
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-3 text-center p-6">
                      <div className="flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-teal-600 shadow-lg">
                        <Phone className="h-10 w-10 text-white" />
                      </div>
                      <p className="font-heading text-xl font-semibold">
                        {role === "doctor"
                          ? appointment.patientName
                          : appointment.doctorName}
                      </p>
                      <p className="text-sm text-slate-300">
                        Audio Teleconsultation ·{" "}
                        {connState === "connected"
                          ? formatTimer(elapsedSec)
                          : connState}
                      </p>
                    </div>
                  )}

                  {connState !== "connected" && isVideo && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-900/50">
                      <div className="rounded-2xl bg-slate-900/90 px-5 py-3 text-sm font-medium text-sky-200">
                        {connState === "ringing"
                          ? `Calling ${appointment.patientName}...`
                          : "Waiting for peer media stream..."}
                      </div>
                    </div>
                  )}

                  {/* Local PiP video */}
                  {isVideo && (
                    <div className="absolute bottom-4 right-4 h-28 w-40 sm:h-36 sm:w-52 overflow-hidden rounded-xl border-2 border-white/30 bg-slate-800 shadow-lg">
                      <video
                        ref={localVideoRef}
                        autoPlay
                        muted
                        playsInline
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}
                </div>

                {/* Bottom Controls Bar */}
                <div className="flex flex-wrap items-center justify-center gap-3 bg-slate-900/95 px-4 py-4">
                  <Button
                    type="button"
                    variant={micMuted ? "destructive" : "secondary"}
                    onClick={toggleMic}
                  >
                    {micMuted ? (
                      <MicOff className="h-4 w-4" />
                    ) : (
                      <Mic className="h-4 w-4" />
                    )}
                    {micMuted ? "Unmute" : "Mute"}
                  </Button>

                  {isVideo && (
                    <Button
                      type="button"
                      variant={camOff ? "destructive" : "secondary"}
                      onClick={toggleCam}
                    >
                      {camOff ? (
                        <VideoOff className="h-4 w-4" />
                      ) : (
                        <Video className="h-4 w-4" />
                      )}
                      {camOff ? "Camera Off" : "Camera On"}
                    </Button>
                  )}

                  <Button
                    type="button"
                    variant="outline"
                    className="bg-slate-800 border-slate-700 text-white hover:bg-slate-700"
                    onClick={() => setShowChat((v) => !v)}
                  >
                    <MessageSquare className="h-4 w-4" />
                    Chat ({messages.length})
                  </Button>

                  <Button
                    type="button"
                    variant="destructive"
                    onClick={handleEndCall}
                  >
                    <PhoneOff className="h-4 w-4" />
                    End Call
                  </Button>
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
                        No messages yet. Send notes or questions here.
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
                    <Button type="submit" size="icon" aria-label="Send message">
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
