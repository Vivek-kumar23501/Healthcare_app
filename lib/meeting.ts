import crypto from "crypto";

export type MeetingProvider = "jitsi" | "google-meet" | "custom";

function getMeetingBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_MEETING_BASE_URL || "https://meet.jit.si")
    .trim()
    .replace(/\/+$/, "");
}

/**
 * Generates an unguessable private Jitsi Meet room link (no WebSocket server
 * required; works natively on Vercel + supports iframe embedding).
 */
export function generateInstantMeetingLink(
  appointmentId: string,
  consultationType: "video" | "audio" | "in-person" = "video"
): string {
  const shortId = String(appointmentId).slice(-8);
  const rand = crypto.randomBytes(4).toString("hex");
  const room = `SwasthyaKavach-${shortId}-${rand}`;
  const isAudioOnly = consultationType === "audio";

  const hashParts = [
    "config.prejoinConfig.enabled=false",
    "config.disableDeepLinking=true",
  ];
  if (isAudioOnly) {
    hashParts.push("config.startWithVideoMuted=true");
  }

  return `${getMeetingBaseUrl()}/${room}#${hashParts.join("&")}`;
}

export function detectMeetingProvider(url: string): MeetingProvider {
  const lower = url.toLowerCase();
  if (lower.includes("meet.google.com")) return "google-meet";
  if (lower.includes("jit.si") || lower.includes("jitsi")) return "jitsi";
  return "custom";
}

export function isEmbeddableMeetingUrl(url: string): boolean {
  const lower = url.toLowerCase();
  if (!lower) return false;
  if (lower.includes("meet.google.com")) return false;
  const configuredHost = (() => {
    try {
      return new URL(getMeetingBaseUrl()).hostname.toLowerCase();
    } catch {
      return "meet.jit.si";
    }
  })();
  return (
    lower.includes("jit.si/") ||
    lower.includes("jitsi") ||
    lower.includes(configuredHost)
  );
}

/**
 * Sets Jitsi display name in the URL hash fragment, or leaves Google Meet /
 * custom URLs untouched.
 */
export function buildParticipantJoinUrl(
  meetingUrl: string,
  participantName: string
): string {
  if (!meetingUrl) return "";
  try {
    const parsed = new URL(meetingUrl);
    if (
      parsed.hostname.toLowerCase().includes("jit.si") ||
      parsed.hostname.toLowerCase().includes("jitsi") ||
      parsed.origin.toLowerCase() === getMeetingBaseUrl().toLowerCase()
    ) {
      const existing = parsed.hash.replace(/^#/, "");
      const parts = existing
        ? existing
            .split("&")
            .filter((p) => !p.startsWith("userInfo.displayName="))
        : ["config.prejoinConfig.enabled=false", "config.disableDeepLinking=true"];
      const safeName = (participantName.trim() || "Participant").replace(
        /["#&]/g,
        " "
      );
      parts.push(
        `userInfo.displayName=${encodeURIComponent(JSON.stringify(safeName))}`
      );
      parsed.hash = parts.join("&");
      return parsed.toString();
    }
    return meetingUrl;
  } catch {
    return meetingUrl;
  }
}
