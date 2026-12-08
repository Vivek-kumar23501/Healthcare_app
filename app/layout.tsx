
import "./globals.css";
import type { Metadata } from "next";
import { Inter, Poppins } from "next/font/google";

import { ToastProvider } from "@/components/ui/toast";
import { SocketProvider } from "@/components/providers/socket-provider";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

const siteUrl =
  process.env.NEXT_PUBLIC_APP_URL || "https://smartcare-flax-one.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Swasthya Kavach | Intelligent Healthcare System",
    template: "%s | Swasthya Kavach",
  },
  description:
    "Swasthya Kavach connects patients, doctors, hospitals, and health administrators in one intelligent, secure medical platform.",
  keywords: [
    "Swasthya Kavach",
    "Intelligent Healthcare System",
    "SmartCare",
    "Online Doctor Appointment",
    "Verified Hospitals",
    "Teleconsultation",
  ],
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
  },
  ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? {
        verification: {
          google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
        },
      }
    : {}),
  openGraph: {
    title: "Swasthya Kavach | Intelligent Healthcare System",
    description:
      "One intelligent, secure platform for patients, doctors, hospitals, and health administrators.",
    url: "/",
    siteName: "Swasthya Kavach",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${poppins.variable}`}>
      <body className="min-h-screen bg-white text-slate-900 antialiased">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <ToastProvider>
          <SocketProvider>{children}</SocketProvider>
        </ToastProvider>
      </body>
    </html>
  );
}