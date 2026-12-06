import Link from "next/link";
import { HeartPulse } from "lucide-react";

interface BrandLogoProps {
  href?: string;
  size?: "sm" | "md";
}

export function BrandLogo({ href = "/", size = "md" }: BrandLogoProps) {
  const iconBox = size === "sm" ? "h-8 w-8 rounded-lg" : "h-10 w-10 rounded-xl";
  const iconSize = size === "sm" ? "h-4 w-4" : "h-5 w-5";
  const textSize = size === "sm" ? "text-lg" : "text-xl";

  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2.5 font-heading font-bold tracking-tight text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded-xl"
    >
      <span
        className={`flex ${iconBox} items-center justify-center bg-gradient-to-br from-sky-500 to-teal-600 text-white shadow-sm`}
      >
        <HeartPulse className={iconSize} aria-hidden="true" />
      </span>
      <span className={textSize}>
        Smart<span className="text-sky-600">Care</span>
      </span>
    </Link>
  );
}
