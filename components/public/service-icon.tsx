import {
  Ambulance,
  Baby,
  HeartPulse,
  Hospital,
  Microscope,
  Pill,
  Stethoscope,
} from "lucide-react";
import type { ServiceModule } from "@/lib/public-data";

export function ServiceIcon({
  name,
  className = "h-6 w-6",
}: {
  name: ServiceModule["iconName"];
  className?: string;
}) {
  switch (name) {
    case "Microscope":
      return <Microscope className={className} aria-hidden="true" />;
    case "Baby":
      return <Baby className={className} aria-hidden="true" />;
    case "Ambulance":
      return <Ambulance className={className} aria-hidden="true" />;
    case "Pill":
      return <Pill className={className} aria-hidden="true" />;
    case "Stethoscope":
      return <Stethoscope className={className} aria-hidden="true" />;
    case "HeartPulse":
      return <HeartPulse className={className} aria-hidden="true" />;
    case "Hospital":
      return <Hospital className={className} aria-hidden="true" />;
  }
}
