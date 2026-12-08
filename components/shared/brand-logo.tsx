import Link from "next/link";
import { HeartPulse } from "lucide-react";

interface BrandLogoProps {
  href?: string;
  size?: "sm" | "md";
}

export function BrandLogo({ href = "/", size = "md" }: BrandLogoProps) {
  const iconBox = size === "sm" ? "h-8 w-8 rounded-lg" : "h-10 w-10 rounded-xl";
  const iconSize = size === "sm" ? "h-4 w-4" : "h-5 w-5";
  const textSize = size === "sm" ? "text-base" : "text-lg sm:text-xl";

  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2.5 rounded-xl font-heading tracking-tight text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
    >
      <span
        className={`relative flex ${iconBox} shrink-0 items-center justify-center bg-gradient-to-br from-sky-500 via-cyan-500 to-teal-600 text-white shadow-sm ring-1 ring-sky-400/30`}
      >
        <HeartPulse className={iconSize} aria-hidden="true" />
      </span>
      <span className="flex flex-col leading-none">
        <span className={`${textSize} font-bold tracking-tight`}>
          <span className="text-slate-900">Swasthya</span>{" "}
          <span className="bg-gradient-to-r from-sky-600 to-teal-600 bg-clip-text text-transparent">
            Kavach
          </span>
        </span>
        {size === "md" && (
          <span className="mt-0.5 text-[9.5px] font-semibold uppercase tracking-[0.18em] text-teal-700">
            Healthcare Shield
          </span>
        )}
      </span>
    </Link>
  );
}
