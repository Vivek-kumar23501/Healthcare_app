import crypto from "crypto";

export type MeetingProvider = "mirotalk" | "google-meet" | "custom";

/**
 * Generates an unguessable instant peer-to-peer meeting room link (no login or
 * WebSocket server required; works natively on Vercel + allows iframe embedding).
 */
export function generateInstantMeetingLink(
  appointmentId: string,
  consultationType: "video" | "audio" | "in-person" = "video"
): string {
  const shortId = String(appointmentId).slice(-8);
  const rand = crypto.randomBytes(4).toString("hex");
  const room = `SwasthyaKavach-${shortId}-${rand}`;
  const isVideo = consultationType === "video";
  const base = (
    process.env.NEXT_PUBLIC_MEETING_BASE_URL || "https://p2p.mirotalk.com"
  )
    .trim()
    .replace(/\/+$/, "");

  const params = new URLSearchParams({
    room,
    audio: "1",
    video: isVideo ? "1" : "0",
    chat: "1",
    screen: "1",
  });
  return `${base}/join?${params.toString()}`;
}

export function detectMeetingProvider(url: string): MeetingProvider {
  const lower = url.toLowerCase();
  if (lower.includes("meet.google.com")) return "google-meet";
  if (lower.includes("mirotalk")) return "mirotalk";
  return "custom";
}

export function isEmbeddableMeetingUrl(url: string): boolean {
  return url.toLowerCase().includes("mirotalk.com/join");
}

/**
 * Appends participant display name for MiroTalk links, or leaves Google Meet /
 * custom URLs untouched.
 */
export function buildParticipantJoinUrl(
  meetingUrl: string,
  participantName: string
): string {
  if (!meetingUrl) return "";
  try {
    const parsed = new URL(meetingUrl);
    if (parsed.hostname.toLowerCase().includes("mirotalk")) {
      parsed.searchParams.set("name", participantName.trim() || "Participant");
      return parsed.toString();
    }
    return meetingUrl;
  } catch {
    return meetingUrl;
  }
}
