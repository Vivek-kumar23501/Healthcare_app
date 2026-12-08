import { Badge } from "@/components/ui/badge";

const STATUS_MAP: Record<
  string,
  { label: string; variant: "default" | "teal" | "success" | "warning" | "danger" | "neutral" }
> = {
  pending: { label: "Pending", variant: "warning" },
  confirmed: { label: "Confirmed", variant: "default" },
  completed: { label: "Completed", variant: "success" },
  cancelled: { label: "Cancelled", variant: "danger" },
  rejected: { label: "Rejected", variant: "danger" },
  active: { label: "Active", variant: "success" },
  inactive: { label: "Inactive", variant: "neutral" },
  verified: { label: "Verified", variant: "teal" },
  unverified: { label: "Unverified", variant: "warning" },
  ringing: { label: "Ringing", variant: "warning" },
  missed: { label: "Missed", variant: "danger" },
  declined: { label: "Declined", variant: "danger" },
  idle: { label: "Not Started", variant: "neutral" },
  video: { label: "Video", variant: "default" },
  audio: { label: "Audio", variant: "teal" },
  "in-person": { label: "In-Person", variant: "neutral" },
};

export function StatusBadge({ status }: { status: string }) {
  const key = status.toLowerCase();
  const cfg = STATUS_MAP[key] ?? { label: status, variant: "neutral" as const };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}
