export function getPublicSiteUrl(): string {
  const configured = (process.env.NEXT_PUBLIC_APP_URL || "")
    .trim()
    .replace(/\/+$/, "");

  const vercelHost = (
    process.env.VERCEL_PROJECT_PRODUCTION_URL ||
    process.env.VERCEL_URL ||
    ""
  ).trim();

  if (configured && (!process.env.VERCEL || !configured.includes("localhost"))) {
    return configured;
  }

  if (vercelHost) {
    return `https://${vercelHost.replace(/^https?:\/\//i, "")}`;
  }

  return configured || "https://smartcare-flax-one.vercel.app";
}
