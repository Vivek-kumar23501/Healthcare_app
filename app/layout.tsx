
import "./globals.css";
import type { Metadata } from "next";
import { Inter, Poppins } from "next/font/google";

import { ToastProvider } from "@/components/ui/toast";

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

export const metadata: Metadata = {
  metadataBase: new URL("https://smartcare-flax-one.vercel.app"),
  title: {
    default: "SmartCare | Intelligent Healthcare System",
    template: "%s | SmartCare",
  },
  description:
    "SmartCare connects patients, doctors, hospitals, and health administrators in one intelligent, secure medical platform.",
  openGraph: {
    title: "SmartCare | Intelligent Healthcare System",
    description:
      "One intelligent, secure platform for patients, doctors, hospitals, and health administrators.",
    url: "https://smartcare-flax-one.vercel.app",
    siteName: "SmartCare",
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
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}