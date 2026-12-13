"use client";

import type { AgriAiSectionData } from "@/types/agri-ai";
import TelemetryDashboardCard from "./TelemetryDashboardCard";

interface AgriAiClientProps {
  data: AgriAiSectionData;
}

export default function AgriAiClient({ data }: AgriAiClientProps) {
  const { station, alternativeStations } = data;

  return (
    <section
      id="agri-ai"
      aria-labelledby="agri-ai-title"
      className="relative w-full bg-background py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 id="agri-ai-title" className="text-center">Plan your harvest</h2>
        <p className="mx-auto mt-3 mb-6 text-center text-muted">Choose a region to see a sample crop update.</p>
        <TelemetryDashboardCard station={station} alternativeStations={alternativeStations} />
      </div>
    </section>
  );
}
