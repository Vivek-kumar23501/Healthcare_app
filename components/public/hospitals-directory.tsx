"use client";

import * as React from "react";
import { Building2, MapPin, Phone, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface PublicHospital {
  _id: string;
  name: string;
  regNo: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  type: string;
  departments: string[];
  phone: string;
}

export function HospitalsDirectory() {
  const [hospitals, setHospitals] = React.useState<PublicHospital[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [query, setQuery] = React.useState("");
  const [city, setCity] = React.useState("all");
  const [type, setType] = React.useState("all");

  React.useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const res = await fetch("/api/public/hospitals");
        const data = await res.json();
        if (active && Array.isArray(data.hospitals)) {
          setHospitals(data.hospitals);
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

  const cities = React.useMemo(
    () => Array.from(new Set(hospitals.map((h) => h.city))).sort(),
    [hospitals]
  );
  const types = React.useMemo(
    () => Array.from(new Set(hospitals.map((h) => h.type))).sort(),
    [hospitals]
  );

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return hospitals.filter((h) => {
      if (city !== "all" && h.city.toLowerCase() !== city.toLowerCase()) {
        return false;
      }
      if (type !== "all" && h.type.toLowerCase() !== type.toLowerCase()) {
        return false;
      }
      if (q) {
        const hay = `${h.name} ${h.city} ${h.state} ${h.type} ${h.departments.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [hospitals, query, city, type]);

  return (
    <div className="space-y-8">
      <Card className="border-sky-100">
        <CardContent className="grid gap-4 p-5 md:grid-cols-4">
          <div className="md:col-span-2">
            <label htmlFor="hosp-search" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Search Hospitals or Departments
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <Input
                id="hosp-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Hospital name, city, cardiology..."
                className="pl-10"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              City
            </label>
            <Select value={city} onValueChange={setCity}>
              <SelectTrigger aria-label="Filter hospitals by city">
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

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Hospital Type
            </label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger aria-label="Filter hospitals by type">
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {types.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <div className="grid gap-6 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6 space-y-4">
                <Skeleton className="h-6 w-2/3" />
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-20 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-14 text-center space-y-2">
            <Building2 className="mx-auto h-10 w-10 text-teal-400" aria-hidden="true" />
            <h2 className="font-heading text-lg font-semibold text-slate-900">
              No matching hospitals found
            </h2>
            <p className="text-sm text-slate-600">
              Try adjusting your city or search terms.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {filtered.map((h) => (
            <Card key={h._id} className="transition-shadow hover:shadow-soft">
              <CardContent className="p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Badge variant="default">{h.type}</Badge>
                    <h2 className="mt-2 font-heading text-xl font-semibold text-slate-900">
                      {h.name}
                    </h2>
                    <p className="text-xs text-slate-500">Reg No: {h.regNo}</p>
                  </div>
                </div>

                <div className="space-y-1.5 text-sm text-slate-600">
                  <p className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" aria-hidden="true" />
                    <span>
                      {h.address}, {h.city}, {h.state} - {h.pincode}
                    </span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Phone className="h-4 w-4 shrink-0 text-teal-600" aria-hidden="true" />
                    <span>{h.phone}</span>
                  </p>
                </div>

                <div className="border-t border-slate-100 pt-3">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Departments
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {h.departments.map((dept) => (
                      <Badge key={dept} variant="teal">
                        {dept}
                      </Badge>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
