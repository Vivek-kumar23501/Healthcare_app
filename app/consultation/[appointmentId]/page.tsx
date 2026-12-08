"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ClipboardList,
  Copy,
  Mail,
  MessageSquare,
  Mic,
  MicOff,
  PanelRightClose,
  PanelRightOpen,
  Phone,
  PhoneOff,
  RefreshCw,
  Send,
  ShieldAlert,
  Video,
  VideoOff,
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

interface SignalMessage {
  _id: string;
  senderRole: "user" | "doctor";
  senderTabId: string;
  targetTabId?: string;
  type: "join" | "offer" | "answer" | "ice" | "end";
  payload?: unknown;
}

type ConnState = "initializing" | "waiting" | "connecting" | "connected" | "reconnecting" | "ended";

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function ConsultationRoomPage() {
  const params = useParams<{ appointmentId: string }>();
  const appointmentId = params.appointmentId;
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
  const [sendingChat, setSendingChat] = React.useState(false);
  const [showChat, setShowChat] = React.useState(true);
  const [showHistory, setShowHistory] = React.useState(false);
  const [sendingInvite, setSendingInvite] = React.useState(false);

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
  const remoteStreamRef = React.useRef<MediaStream | null>(null);
  const pendingCandidatesRef = React.useRef<RTCIceCandidateInit[]>([]);
  const outgoingIceRef = React.useRef<RTCIceCandidateInit[]>([]);
  const iceFlushTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const tabIdRef = React.useRef<string>("");
  const cursorRef = React.useRef<string>("");
  const offeredPatientTabRef = React.useRef<string>("");
  const peerTabIdRef = React.useRef<string>("");
  const makingOfferRef = React.useRef(false);
  const chatEndRef = React.useRef<HTMLDivElement | null>(null);
  const initialHydratedRef = React.useRef(false);

  if (!tabIdRef.current && typeof window !== "undefined") {
    tabIdRef.current =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `tab_${Math.random().toString(36).slice(2)}_${Date.now()}`;
  }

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
          if (json.appointment?.status === "completed") {
            setConnState("ended");
            setCallEndedSummary({
              duration: json.appointment.callDuration || 0,
              status: "completed",
            });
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
    if (iceFlushTimerRef.current) {
      clearTimeout(iceFlushTimerRef.current);
      iceFlushTimerRef.current = null;
    }
    outgoingIceRef.current = [];
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    remoteStreamRef.current = null;
  }, []);

  const postSignal = React.useCallback(
    async (body: {
      type: "join" | "offer" | "answer" | "ice" | "end";
      targetTabId?: string;
      payload?: unknown;
    }) => {
      try {
        const res = await fetch(`/api/consultation/${appointmentId}/signal`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: body.type,
            senderTabId: tabIdRef.current,
            targetTabId: body.targetTabId || "",
            payload: body.payload,
          }),
        });
        if (res.ok) {
          const json = await res.json().catch(() => null);
          if (!cursorRef.current && json?.signalId) {
            cursorRef.current = json.signalId;
          }
        }
      } catch {
        // transient network error
      }
    },
    [appointmentId]
  );

  const ensureLocalMedia = React.useCallback(
    async (isVideo: boolean): Promise<MediaStream | null> => {
      if (localStreamRef.current) {
        if (localVideoRef.current && isVideo) {
          localVideoRef.current.srcObject = localStreamRef.current;
        }
        return localStreamRef.current;
      }

      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices?.getUserMedia
      ) {
        setMediaError(
          "Camera/mic API requires HTTPS or localhost. You can still receive the peer stream."
        );
        return null;
      }

      try {
        setMediaError(null);
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: isVideo ? { facingMode: "user" } : false,
        });
        localStreamRef.current = stream;
        if (localVideoRef.current && isVideo) {
          localVideoRef.current.srcObject = stream;
        }
        return stream;
      } catch (err: unknown) {
        const name = (err as { name?: string })?.name || "";
        // Fallback to audio-only if camera is busy on the same device
        if (isVideo && (name === "NotReadableError" || name === "NotFoundError")) {
          try {
            const audioOnly = await navigator.mediaDevices.getUserMedia({
              audio: true,
              video: false,
            });
            localStreamRef.current = audioOnly;
            setMediaError(
              "Camera is in use by another window or unavailable — audio active & receiving peer video."
            );
            return audioOnly;
          } catch {
            // fall through to banner
          }
        }
        if (name === "NotAllowedError" || name === "PermissionDeniedError") {
          setMediaError(
            "Camera/mic permission denied. Allow access in your browser address bar, then click Retry."
          );
        } else if (name === "NotReadableError") {
          setMediaError(
            "Camera/mic is currently locked by another app/tab. Receiving peer video/audio only."
          );
        } else {
          setMediaError(
            "No camera/mic found. You can still watch & listen to the peer."
          );
        }
        return null;
      }
    },
    []
  );

  const createPeerConnection = React.useCallback(
    async (
      iceServers: RTCIceServer[],
      isVideo: boolean,
      targetTabId?: string
    ): Promise<RTCPeerConnection> => {
      if (pcRef.current) {
        pcRef.current.close();
        pcRef.current = null;
      }
      pendingCandidatesRef.current = [];
      remoteStreamRef.current = new MediaStream();

      const pc = new RTCPeerConnection({ iceServers });

      const stream = await ensureLocalMedia(isVideo);
      const hasAudioTrack = Boolean(stream && stream.getAudioTracks().length > 0);
      const hasVideoTrack = Boolean(stream && stream.getVideoTracks().length > 0);

      if (stream) {
        for (const track of stream.getTracks()) {
          pc.addTrack(track, stream);
        }
      }
      // Ensure peer can always receive even when one side has no hardware camera/mic
      if (!hasAudioTrack) {
        pc.addTransceiver("audio", { direction: "recvonly" });
      }
      if (isVideo && !hasVideoTrack) {
        pc.addTransceiver("video", { direction: "recvonly" });
      }

      pc.onicecandidate = (event) => {
        if (!event.candidate) return;
        outgoingIceRef.current.push(event.candidate.toJSON());
        if (!iceFlushTimerRef.current) {
          iceFlushTimerRef.current = setTimeout(() => {
            const batch = outgoingIceRef.current.splice(0);
            iceFlushTimerRef.current = null;
            if (batch.length > 0) {
              postSignal({
                type: "ice",
                targetTabId: targetTabId || peerTabIdRef.current,
                payload: batch,
              });
            }
          }, 150);
        }
      };

      pc.ontrack = (event) => {
        const dest = remoteStreamRef.current || new MediaStream();
        if (event.streams && event.streams[0]) {
          for (const t of event.streams[0].getTracks()) {
            if (!dest.getTracks().some((x) => x.id === t.id)) {
              dest.addTrack(t);
            }
          }
        } else {
          dest.addTrack(event.track);
        }
        remoteStreamRef.current = dest;
        if (remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = dest;
        }
        if (remoteAudioRef.current) {
          remoteAudioRef.current.srcObject = dest;
        }
        setConnState("connected");
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "connected") {
          setConnState("connected");
        } else if (
          pc.connectionState === "disconnected" ||
          pc.connectionState === "failed"
        ) {
          setConnState("reconnecting");
        }
      };

      pcRef.current = pc;
      return pc;
    },
    [ensureLocalMedia, postSignal]
  );

  // Immediately open camera/mic & run 1-second HTTP WebRTC signaling loop
  React.useEffect(() => {
    if (!data) return;
    if (data.appointment.status === "completed") return;

    let active = true;
    const isVideo = data.appointment.consultationType === "video";
    const myRole = data.role;

    const sendOfferToPatient = async (patientTabId: string) => {
      if (makingOfferRef.current) return;
      makingOfferRef.current = true;
      try {
        peerTabIdRef.current = patientTabId;
        setConnState("connecting");
        const pc = await createPeerConnection(
          data.iceServers,
          isVideo,
          patientTabId
        );
        const offer = await pc.createOffer({
          offerToReceiveAudio: true,
          offerToReceiveVideo: isVideo,
        });
        await pc.setLocalDescription(offer);
        await postSignal({
          type: "offer",
          targetTabId: patientTabId,
          payload: offer,
        });
      } catch (err) {
        console.error("Offer creation failed:", err);
      } finally {
        makingOfferRef.current = false;
      }
    };

    const handleSignal = async (msg: SignalMessage) => {
      if (!active) return;

      if (msg.type === "join") {
        peerTabIdRef.current = msg.senderTabId;
        if (
          myRole === "doctor" &&
          msg.senderTabId !== offeredPatientTabRef.current
        ) {
          offeredPatientTabRef.current = msg.senderTabId;
          await sendOfferToPatient(msg.senderTabId);
        }
        return;
      }

      if (msg.type === "offer" && myRole === "user") {
        try {
          peerTabIdRef.current = msg.senderTabId;
          setConnState("connecting");
          const pc = await createPeerConnection(
            data.iceServers,
            isVideo,
            msg.senderTabId
          );
          const sdp = msg.payload as RTCSessionDescriptionInit;
          await pc.setRemoteDescription(new RTCSessionDescription(sdp));
          for (const cand of pendingCandidatesRef.current) {
            await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
          }
          pendingCandidatesRef.current = [];
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          await postSignal({
            type: "answer",
            targetTabId: msg.senderTabId,
            payload: answer,
          });
        } catch (err) {
          console.error("Offer handle failed:", err);
        }
        return;
      }

      if (msg.type === "answer" && myRole === "doctor") {
        const pc = pcRef.current;
        if (!pc || pc.signalingState !== "have-local-offer") return;
        const sdp = msg.payload as RTCSessionDescriptionInit;
        await pc.setRemoteDescription(new RTCSessionDescription(sdp));
        for (const cand of pendingCandidatesRef.current) {
          await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
        }
        pendingCandidatesRef.current = [];
        return;
      }

      if (msg.type === "ice") {
        const pc = pcRef.current;
        const list = Array.isArray(msg.payload)
          ? (msg.payload as RTCIceCandidateInit[])
          : [msg.payload as RTCIceCandidateInit];
        for (const cand of list) {
          if (!cand) continue;
          if (pc && pc.remoteDescription) {
            await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
          } else {
            pendingCandidatesRef.current.push(cand);
          }
        }
        return;
      }

      if (msg.type === "end") {
        stopMediaAndPeer();
        setConnState("ended");
        setCallEndedSummary({
          duration: elapsedSecRef.current,
          status: "completed",
        });
        toast({ title: "Consultation ended", variant: "default" });
        fetchRoom(true);
      }
    };

    const pollSignals = async () => {
      if (!active) return;
      try {
        const qs = new URLSearchParams({ tabId: tabIdRef.current });
        if (cursorRef.current) qs.set("afterId", cursorRef.current);
        const res = await fetch(
          `/api/consultation/${appointmentId}/signal?${qs.toString()}`,
          { cache: "no-store" }
        );
        if (!res.ok || !active) return;
        const json = await res.json();
        if (json.cursor) {
          cursorRef.current = json.cursor;
        }
        const signals: SignalMessage[] = json.signals || [];
        for (const s of signals) {
          await handleSignal(s);
        }
      } catch {
        // retry next tick
      }
    };

    // 1) Open camera/mic right away
    ensureLocalMedia(isVideo).then(async () => {
      if (!active) return;
      setConnState("waiting");
      // 2) Fetch existing join cursor & check if peer is already waiting
      await pollSignals();
      // 3) Announce our own presence
      await postSignal({ type: "join" });
    });

    const signalTimer = setInterval(() => {
      if (document.visibilityState === "visible") {
        pollSignals();
      }
    }, 1000);

    // 3.5-second chat & prescription sync via HTTP
    const roomSyncTimer = setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchRoom(true);
      }
    }, 3500);

    return () => {
      active = false;
      clearInterval(signalTimer);
      clearInterval(roomSyncTimer);
      stopMediaAndPeer();
    };
    // Run once when consultation metadata loads
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Boolean(data)]);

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

  async function handleReconnect() {
    if (!data) return;
    offeredPatientTabRef.current = "";
    tabIdRef.current =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `tab_${Math.random().toString(36).slice(2)}_${Date.now()}`;
    setConnState("waiting");
    await ensureLocalMedia(data.appointment.consultationType === "video");
    await postSignal({ type: "join" });
    toast({ title: "Reconnecting video/audio...", variant: "default" });
  }

  async function handleEndCall() {
    await postSignal({
      type: "end",
      targetTabId: peerTabIdRef.current,
      payload: { duration: elapsedSecRef.current },
    });
    stopMediaAndPeer();
    setConnState("ended");
    setCallEndedSummary({
      duration: elapsedSecRef.current,
      status: "completed",
    });
  }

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
        description: "Patient can open the direct link immediately.",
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

        <div className="flex flex-wrap items-center gap-2">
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
            {connState === "connected"
              ? `Connected · ${formatTimer(elapsedSec)}`
              : connState === "connecting"
                ? "Connecting Peer..."
                : connState === "reconnecting"
                  ? "Reconnecting..."
                  : connState === "ended"
                    ? "Call Ended"
                    : "Camera Ready · Waiting for peer"}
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

          {role === "doctor" && connState !== "ended" && (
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
                  Retry Camera / Mic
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
              <Card className="overflow-hidden border-slate-200 bg-slate-900 text-white shadow-soft">
                <div className="relative aspect-video w-full bg-slate-950 flex items-center justify-center">
                  {/* Remote Audio always mounted */}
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
                        Audio Call ·{" "}
                        {connState === "connected"
                          ? formatTimer(elapsedSec)
                          : "Waiting for other side to join..."}
                      </p>
                    </div>
                  )}

                  {connState !== "connected" && isVideo && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-900/45">
                      <div className="rounded-2xl bg-slate-900/90 px-5 py-3 text-sm font-medium text-sky-200 border border-white/10">
                        {connState === "connecting"
                          ? "Connecting both cameras..."
                          : `Camera active — waiting for ${
                              role === "doctor"
                                ? appointment.patientName
                                : appointment.doctorName
                            } to open link`}
                      </div>
                    </div>
                  )}

                  {/* Local PiP camera preview (opens immediately on mount) */}
                  {isVideo && (
                    <div className="absolute bottom-4 right-4 h-28 w-40 sm:h-36 sm:w-52 overflow-hidden rounded-xl border-2 border-white/40 bg-slate-800 shadow-lg">
                      <video
                        ref={localVideoRef}
                        autoPlay
                        muted
                        playsInline
                        className="h-full w-full object-cover -scale-x-100"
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
                    onClick={handleReconnect}
                  >
                    <RefreshCw className="h-4 w-4" />
                    Reconnect
                  </Button>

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
