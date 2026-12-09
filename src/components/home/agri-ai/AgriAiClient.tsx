"use client";

import type { AgriAiSectionData } from "@/types/agri-ai";
import TelemetryDashboardCard from "./TelemetryDashboardCard";
import { Sprout, TrendingUp } from "lucide-react";

interface AgriAiClientProps {
  data: AgriAiSectionData;
}

export default function AgriAiClient({ data }: AgriAiClientProps) {
  const { badge, heading, description, station, alternativeStations } = data;

  return (
    <section
      id="agri-ai"
      aria-labelledby="agri-ai-title"
      className="relative w-full bg-background py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
          {/* Left Column: Heading and Context */}
          <div className="flex flex-col items-start lg:col-span-5">
            <div className="mb-3 flex items-center gap-2">
              <span className="size-2 rounded-full bg-accent" />
              <span className="text-xs font-semibold text-muted">
                {badge}
              </span>
            </div>

            <h2
              id="agri-ai-title"
              className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight text-foreground"
            >
              {heading.line1} {heading.line2}
            </h2>

            <p className="mt-4 text-base leading-relaxed text-muted">
              {description}
            </p>

            <div className="mt-8 space-y-4 w-full">
              <div className="rounded bg-surface p-4 border border-border">
                <div className="flex items-center gap-2 text-foreground font-semibold text-sm">
                  <Sprout className="size-4 text-accent" />
                  <span>Grounded Agronomy RAG</span>
                </div>
                <p className="mt-1 text-xs text-muted leading-relaxed">
                  Region-aware guidance for crop selection, irrigation timing, pest prevention, and soil preparation across Bangladesh.
                </p>
              </div>

              <div className="rounded bg-surface p-4 border border-border">
                <div className="flex items-center gap-2 text-foreground font-semibold text-sm">
                  <TrendingUp className="size-4 text-accent" />
                  <span>Crop Cycle & Harvest Planning</span>
                </div>
                <p className="mt-1 text-xs text-muted leading-relaxed">
                  Tracks growth milestones from seeding to harvest readiness so farmers and buyers align on supply windows.
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: AgriAI Hub Overview */}
          <div className="w-full lg:col-span-7">
            <TelemetryDashboardCard
              station={station}
              alternativeStations={alternativeStations}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
