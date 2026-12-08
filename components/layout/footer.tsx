import Link from "next/link";
import { Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-gradient-to-b from-slate-50 to-sky-50/40 text-slate-700">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <BrandLogo />
            <p className="text-sm leading-relaxed text-slate-600">
              An intelligent, unified digital healthcare ecosystem connecting
              patients, verified doctors, accredited hospitals, and public health
              analytics.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-medium text-teal-800">
              <ShieldCheck className="h-4 w-4 text-teal-600" aria-hidden="true" />
              HIPAA-inspired Security & Encrypted Auth
            </div>
          </div>

          <div>
            <h2 className="font-heading text-sm font-semibold uppercase tracking-wider text-slate-900">
              Platform
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/about" className="hover:text-sky-700">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/services" className="hover:text-sky-700">
                  Healthcare Services
                </Link>
              </li>
              <li>
                <Link href="/doctors" className="hover:text-sky-700">
                  Find Doctors
                </Link>
              </li>
              <li>
                <Link href="/hospitals" className="hover:text-sky-700">
                  Partner Hospitals
                </Link>
              </li>
              <li>
                <Link href="/health-tips" className="hover:text-sky-700">
                  Health Tips & Blog
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="font-heading text-sm font-semibold uppercase tracking-wider text-slate-900">
              Portals
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/signup" className="hover:text-sky-700">
                  Patient Registration
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-sky-700">
                  Patient Login
                </Link>
              </li>
              <li>
                <Link href="/login/doctor" className="hover:text-sky-700">
                  Doctor Portal
                </Link>
              </li>
              <li>
                <Link href="/login/hospital" className="hover:text-sky-700">
                  Hospital Portal
                </Link>
              </li>
              <li>
                <Link href="/login/admin" className="hover:text-sky-700">
                  Admin Console
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="font-heading text-sm font-semibold uppercase tracking-wider text-slate-900">
              Contact
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-slate-600">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" aria-hidden="true" />
                <span>Swasthya Kavach MedTech Park, Sector 62, Bengaluru 560001</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-sky-600" aria-hidden="true" />
                <span>+91 800-555-0199 (24/7 Care Desk)</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-sky-600" aria-hidden="true" />
                <span>support@swasthyakavach.health</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} Swasthya Kavach Intelligent Healthcare System. All rights reserved.</p>
          <div className="flex gap-5">
            <Link href="/contact" className="hover:text-sky-700">
              Support
            </Link>
            <Link href="/services" className="hover:text-sky-700">
              Modules Roadmap
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
