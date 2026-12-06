"use client";

import * as React from "react";
import { BookOpen, Clock } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { HEALTH_TIPS } from "@/lib/public-data";
import { cn } from "@/lib/utils";

export function HealthTipsGrid() {
  const [selectedCategory, setSelectedCategory] = React.useState("All");

  const categories = React.useMemo(
    () => ["All", ...Array.from(new Set(HEALTH_TIPS.map((t) => t.category)))],
    []
  );

  const items = React.useMemo(
    () =>
      selectedCategory === "All"
        ? HEALTH_TIPS
        : HEALTH_TIPS.filter((t) => t.category === selectedCategory),
    [selectedCategory]
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter health tips by category">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            aria-pressed={selectedCategory === cat}
            className={cn(
              "min-h-[40px] rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
              selectedCategory === cat
                ? "bg-sky-600 text-white shadow-sm"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-sky-50"
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {items.map((tip) => (
          <Card key={tip.id} className="flex flex-col justify-between transition-shadow hover:shadow-soft">
            <CardContent className="p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <Badge variant="teal">{tip.category}</Badge>
                <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  {tip.readTime}
                </span>
              </div>

              <div className="space-y-2">
                <h2 className="font-heading text-lg font-semibold text-slate-900">
                  {tip.title}
                </h2>
                <p className="text-sm leading-relaxed text-slate-600">
                  {tip.summary}
                </p>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                  <BookOpen className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
                  {tip.author}
                </span>
                <span>{tip.date}</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
