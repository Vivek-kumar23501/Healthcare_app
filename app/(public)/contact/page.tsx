import type { Metadata } from "next";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ContactForm } from "@/components/public/contact-form";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Reach out to Swasthya Kavach support for patient help, doctor inquiries, or hospital partnership onboarding.",
};

export default function ContactPage() {
  return (
    <div className="bg-gradient-to-b from-sky-50/50 to-white py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
        <div>
          <Badge variant="default">24/7 Care Desk</Badge>
          <h1 className="mt-3 font-heading text-4xl font-bold text-slate-900">
            Contact Swasthya Kavach
          </h1>
          <p className="mt-2 max-w-2xl text-slate-600">
            Reach our clinical coordination team directly. All submissions are
            logged securely for Admin review and email follow-up.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <ContactForm />
          </div>

          <div className="lg:col-span-5 space-y-6">
            <Card className="bg-sky-50/50 border-sky-100">
              <CardContent className="p-6 space-y-4">
                <h2 className="font-heading text-lg font-semibold text-slate-900">
                  Headquarters & Support
                </h2>
                <ul className="space-y-3.5 text-sm text-slate-700">
                  <li className="flex items-start gap-3">
                    <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-sky-600" aria-hidden="true" />
                    <span>
                      Swasthya Kavach MedTech Park, Tower B, Sector 62, Bengaluru,
                      Karnataka 560001
                    </span>
                  </li>
                  <li className="flex items-center gap-3">
                    <Phone className="h-5 w-5 shrink-0 text-teal-600" aria-hidden="true" />
                    <span>+91 800-555-0199</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <Mail className="h-5 w-5 shrink-0 text-sky-600" aria-hidden="true" />
                    <span>support@swasthyakavach.health</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <Clock className="h-5 w-5 shrink-0 text-teal-600" aria-hidden="true" />
                    <span>Mon – Sun: 24/7 Emergency Support</span>
                  </li>
                </ul>
              </CardContent>
            </Card>

            <Card className="overflow-hidden">
              <div className="h-64 w-full bg-slate-100">
                <iframe
                  title="Swasthya Kavach MedTech Park Location Map"
                  src="https://www.openstreetmap.org/export/embed.html?bbox=77.57%2C12.95%2C77.63%2C13.00&layer=mapnik"
                  className="h-full w-full border-0"
                  loading="lazy"
                />
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
