"use client";

import { useState } from "react";
import type { AgriAiStationData } from "@/types/agri-ai";

interface TelemetryDashboardCardProps {
  station: AgriAiStationData;
  alternativeStations?: AgriAiStationData[];
}

export default function TelemetryDashboardCard({
  station: initialStation,
  alternativeStations = [],
}: TelemetryDashboardCardProps) {
  const [currentStation, setCurrentStation] = useState<AgriAiStationData>(initialStation);

  return (
    <div className="produce-card p-4 sm:p-6">
      <div className="flex flex-wrap gap-2">
        {[initialStation, ...alternativeStations].map(station => (
          <button key={station.stationId} type="button"
            aria-pressed={station.stationId === currentStation.stationId}
            onClick={() => setCurrentStation(station)}
            className="min-h-11 rounded-md border border-border px-4 text-sm font-medium aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-accent-foreground">
            {station.location}
          </button>
        ))}
      </div>
      <dl className="my-5 grid gap-4 border-y border-border py-5 sm:grid-cols-3">
        {currentStation.metrics.map(metric => (
          <div key={metric.id} className="flex flex-wrap items-center justify-between gap-2 sm:block">
            <dt className="text-sm text-muted">{metric.label}</dt>
            <dd className="text-lg font-semibold sm:mt-1 sm:text-2xl">{metric.value}</dd>
          </div>
        ))}
      </dl>
      <p className="font-medium">{currentStation.advisory.message}</p>
    </div>
  );
}
