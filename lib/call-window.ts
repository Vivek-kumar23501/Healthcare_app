export interface CallWindowCheck {
  allowed: boolean;
  reason: string;
}

/**
 * Parses an appointment date ("YYYY-MM-DD") and slot ("10:30 AM" or "14:30")
 * and verifies whether current time is within [slotStart - 10 min, slotStart + 60 min].
 * Set NEXT_PUBLIC_ALLOW_ANYTIME_CALL=true in .env.local to test teleconsultation immediately regardless of slot time.
 */
export function isWithinCallWindow(
  dateStr: string,
  slotStr: string,
  now: Date = new Date()
): CallWindowCheck {
  if (process.env.NEXT_PUBLIC_ALLOW_ANYTIME_CALL === "true") {
    return { allowed: true, reason: "Call window open" };
  }

  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  const slotMatch = /^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i.exec(slotStr.trim());
  if (!dateMatch || !slotMatch) {
    return { allowed: true, reason: "Call window open" };
  }

  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]) - 1;
  const day = Number(dateMatch[3]);
  let hour = Number(slotMatch[1]);
  const minute = Number(slotMatch[2]);
  const meridiem = slotMatch[3]?.toUpperCase();

  if (meridiem === "PM" && hour < 12) hour += 12;
  if (meridiem === "AM" && hour === 12) hour = 0;

  const slotStart = new Date(year, month, day, hour, minute, 0, 0);
  const windowStart = new Date(slotStart.getTime() - 10 * 60 * 1000); // 10 min before
  const windowEnd = new Date(slotStart.getTime() + 60 * 60 * 1000); // 30m slot + 30m buffer

  if (now < windowStart) {
    return {
      allowed: false,
      reason: `Call opens 10 minutes before ${dateStr} ${slotStr}.`,
    };
  }
  if (now > windowEnd) {
    return {
      allowed: false,
      reason: `Call window closed for ${dateStr} ${slotStr}.`,
    };
  }

  return { allowed: true, reason: "Call window open" };
}

export function getIceServersConfig(): RTCIceServer[] {
  const raw = process.env.NEXT_PUBLIC_ICE_SERVERS;
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    } catch {
      // fall through to default Google STUN
    }
  }
  return [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ];
}
