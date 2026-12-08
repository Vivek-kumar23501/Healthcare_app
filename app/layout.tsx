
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

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  ),
  title: {
    default: "Swasthya Kavach | Intelligent Healthcare System",
    template: "%s | Swasthya Kavach",
  },
  description:
    "Swasthya Kavach connects patients, doctors, hospitals, and health administrators in one intelligent, secure medical platform.",
  openGraph: {
    title: "Swasthya Kavach | Intelligent Healthcare System",
    description:
      "One intelligent, secure platform for patients, doctors, hospitals, and health administrators.",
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