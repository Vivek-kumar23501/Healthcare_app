import crypto from "crypto";

/**
 * Generates deterministic, unguessable 2-way VDO.Ninja stream URLs so both
 * Doctor and Patient open their camera/mic immediately without any login,
 * lobby, moderator gate, or custom WebSocket server.
 */
export function buildVdoJoinUrl(params: {
  appointmentId: string;
  role: "doctor" | "user";
  participantName: string;
  consultationType: "video" | "audio" | "in-person";
}): string {
  const secret =
    process.env.JWT_SECRET || "swasthya-kavach-vdo-fallback-secret";
  const digest = crypto
    .createHmac("sha256", secret)
    .update(String(params.appointmentId))
    .digest("hex")
    .slice(0, 16);

  const docStream = `skd_${digest}`;
  const patStream = `skp_${digest}`;

  const push = params.role === "doctor" ? docStream : patStream;
  const view = params.role === "doctor" ? patStream : docStream;

  const qs = new URLSearchParams({
    push,
    view,
    label: (params.participantName || params.role).trim(),
  });

  // autostart skips the setup splash screen; webcam/novideo select video vs audio-only; controls keep mute/camera buttons visible
  const flags =
    params.consultationType === "audio"
      ? ["autostart", "novideo", "controls"]
      : ["autostart", "webcam", "controls"];

  return `https://vdo.ninja/?${qs.toString()}&${flags.join("&")}`;
}
