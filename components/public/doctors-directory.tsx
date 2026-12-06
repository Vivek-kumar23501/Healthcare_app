"use client";

import * as React from "react";
import Link from "next/link";
import {
  Building2,
  CalendarClock,
  MapPin,
  Search,
  Stethoscope,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCurrency } from "@/lib/utils";

export interface PublicDoctor {
  _id: string;
  name: string;
  specialization: string;
  qualification: string;
  experience: number;
  fee: number;
  availability: {
    days: string[];
    startTime: string;
    endTime: string;
  };
  hospital: {
    _id: string;
    name: string;
    city: string;
    state: string;
    address: string;
  };
}

export function DoctorsDirectory() {
  const [doctors, setDoctors] = React.useState<PublicDoctor[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [query, setQuery] = React.useState("");
  const [specialization, setSpecialization] = React.useState("all");
  const [city, setCity] = React.useState("all");

  React.useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const res = await fetch("/api/public/doctors");
        const data = await res.json();
        if (active && Array.isArray(data.doctors)) {
          setDoctors(data.doctors);
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const specializations = React.useMemo(
    () => Array.from(new Set(doctors.map((d) => d.specialization))).sort(),
    [doctors]
  );
  const cities = React.useMemo(
    () => Array.from(new Set(doctors.map((d) => d.hospital.city))).sort(),
    [doctors]
  );

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return doctors.filter((doc) => {
      if (
        specialization !== "all" &&
        doc.specialization.toLowerCase() !== specialization.toLowerCase()
      ) {
        return false;
      }
      if (
        city !== "all" &&
        doc.hospital.city.toLowerCase() !== city.toLowerCase()
      ) {
        return false;
      }
      if (q) {
        const hay = `${doc.name} ${doc.specialization} ${doc.qualification} ${doc.hospital.name} ${doc.hospital.city}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [doctors, query, specialization, city]);

  return (
    <div className="space-y-8">
      <Card className="border-sky-100 bg-white">
        <CardContent className="grid gap-4 p-5 md:grid-cols-4">
          <div className="md:col-span-2">
            <label htmlFor="doc-search" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Search Doctor or Hospital
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <Input
                id="doc-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Name, specialty, qualification..."
                className="pl-10"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Specialization
            </label>
            <Select value={specialization} onValueChange={setSpecialization}>
              <SelectTrigger aria-label="Filter by specialization">
                <SelectValue placeholder="All Specialties" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Specialties</SelectItem>
                {specializations.map((spec) => (
                  <SelectItem key={spec} value={spec}>
                    {spec}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              City
            </label>
            <Select value={city} onValueChange={setCity}>
              <SelectTrigger aria-label="Filter by city">
                <SelectValue placeholder="All Cities" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Cities</SelectItem>
                {cities.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Card key={idx}>
              <CardContent className="p-6 space-y-4">
                <Skeleton className="h-6 w-2/3" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-10 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-14 text-center space-y-2">
            <Stethoscope className="mx-auto h-10 w-10 text-sky-400" aria-hidden="true" />
            <h2 className="font-heading text-lg font-semibold text-slate-900">
              No matching doctors found
            </h2>
            <p className="text-sm text-slate-600">
              Try clearing your filters or run the demo seed script to populate sample doctors.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((doc) => (
            <Card key={doc._id} className="flex flex-col justify-between transition-shadow hover:shadow-soft">
              <CardContent className="p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Badge variant="teal">{doc.specialization}</Badge>
                    <h2 className="mt-2 font-heading text-xl font-semibold text-slate-900">
                      {doc.name}
                    </h2>
                    <p className="text-sm text-slate-600">
                      {doc.qualification} · {doc.experience} yrs exp
                    </p>
                  </div>
                  <div className="rounded-xl bg-sky-50 px-3 py-1.5 text-right border border-sky-100">
                    <p className="text-[11px] font-medium text-sky-700">Fee</p>
                    <p className="font-heading text-sm font-bold text-slate-900">
                      {formatCurrency(doc.fee)}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600">
                  <p className="flex items-center gap-2 font-medium text-slate-800">
                    <Building2 className="h-4 w-4 text-sky-600 shrink-0" aria-hidden="true" />
                    <span>{doc.hospital.name}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-teal-600 shrink-0" aria-hidden="true" />
                    <span>
                      {doc.hospital.city}, {doc.hospital.state}
                    </span>
                  </p>
                  <p className="flex items-center gap-2">
                    <CalendarClock className="h-4 w-4 text-sky-600 shrink-0" aria-hidden="true" />
                    <span>
                      {doc.availability.days.join(", ")} ({doc.availability.startTime} –{" "}
                      {doc.availability.endTime})
                    </span>
                  </p>
                </div>

                <Button className="w-full" asChild>
                  <Link href="/dashboard/user?tab=find-doctors">
                    Book Appointment
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
