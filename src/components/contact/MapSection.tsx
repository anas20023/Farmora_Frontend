"use client";

import { Card } from "@heroui/react";
import {
  Copy,
  ExternalLink,
  MapPin,
  Navigation,
  Radio,
} from "lucide-react";
import toast from "react-hot-toast";
import type { OfficeLocation } from "@/types/contact";

interface MapSectionProps {
  offices: OfficeLocation[];
  selectedOffice: OfficeLocation;
  onSelectOffice: (office: OfficeLocation) => void;
}

export default function MapSection({
  offices,
  selectedOffice,
  onSelectOffice,
}: MapSectionProps) {

  const handleCopyCoords = () => {
    const coordsStr = `${selectedOffice.coordinates.lat.toFixed(4)}° N, ${selectedOffice.coordinates.lng.toFixed(4)}° E`;
    navigator.clipboard.writeText(coordsStr);
    toast.success(`Copied coordinates (${coordsStr}) to clipboard!`, {
      icon: "📍",
      style: {
        borderRadius: "12px",
        background: "#0c3928",
        color: "#ffffff",
        fontSize: "13px",
      },
    });
  };

  return (
    <section className="relative w-full">
      <Card className="gap-0 overflow-hidden rounded-lg p-0 border border-border bg-surface">
        {/* Top Header Row with Location Selector Pills */}
        <div className="flex flex-col gap-4 border-b border-border p-5 lg:flex-row lg:items-center lg:justify-between sm:px-7">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="grid size-7 place-items-center rounded-lg bg-surface-secondary text-foreground">
                <MapPin className="size-4" />
              </span>
              <h3 className="text-base font-semibold tracking-tight text-foreground sm:text-lg">
                Interactive Agro-Hub Map & Field Centers
              </h3>
            </div>
            <p className="mt-0.5 text-xs text-muted">
              Select an agricultural hub to view regional coverage and physical location
            </p>
          </div>

          {/* Hub Selection Buttons */}
          <div className="flex flex-wrap items-center gap-1.5 self-start sm:self-auto">
            {offices.map((office) => {
              const isSelected = selectedOffice.id === office.id;
              return (
                <button
                  key={office.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelectOffice(office)}
                  className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                    isSelected
                      ? "bg-accent text-white"
                      : "border border-border bg-surface-secondary text-foreground hover:bg-surface-secondary"
                  }`}
                >
                  <span
                    className={`size-1.5 rounded-full ${
                      isSelected ? "bg-emerald-300" : "bg-emerald-600"
                    }`}
                  />
                  <span>{office.address.division} Hub</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Map Container Area */}
        <div className="grid w-full lg:grid-cols-[1.5fr_1fr]">
          {/* Real Embedded Google Map */}
          <iframe
            key={selectedOffice.id}
            title={`${selectedOffice.name} Map`}
            src={selectedOffice.mapEmbedUrl}
            width="100%"
            height="100%"
            style={{ border: 0 }}
            allowFullScreen={false}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="h-64 w-full sm:h-80 lg:h-full lg:min-h-80 opacity-90 transition-opacity duration-300 hover:opacity-100 dark:brightness-85 dark:contrast-110 dark:invert-[0.9] dark:hue-rotate-180"
          />

          <div className="my-auto p-4 sm:p-6">
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                {/* Styled Pin Icon */}
                <div className="relative mt-0.5 hidden sm:grid size-10 shrink-0 place-items-center rounded-md bg-accent text-white">
                  <MapPin className="size-5" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                      {selectedOffice.hubType}
                    </span>
                    <span className="text-xs font-semibold text-muted">
                      {selectedOffice.address.division} Division
                    </span>
                  </div>

                  <h4 className="mt-1 text-sm font-bold text-foreground sm:text-base">
                    {selectedOffice.name}
                  </h4>

                  <p className="mt-1 text-xs text-muted">
                    {selectedOffice.address.streetAddress}, {selectedOffice.address.upazila},{" "}
                    {selectedOffice.address.district} - {selectedOffice.address.postalCode}
                  </p>

                  {/* Telemetry Node status bar */}
                  <div className="mt-2.5 flex flex-wrap gap-2 items-center justify-between border-t border-border pt-2 text-xs">
                    <span className="flex items-center gap-1.5 font-medium text-foreground">
                      <Radio className="size-3 text-accent" />
                      {selectedOffice.activeSensorsMonitored} Verified Partner Farms
                    </span>

                    <button
                      type="button"
                      onClick={handleCopyCoords}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-foreground hover:underline"
                    >
                      <Copy className="size-3" />
                      <span>
                        {selectedOffice.coordinates.lat.toFixed(2)}°, {selectedOffice.coordinates.lng.toFixed(2)}°
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-3 flex flex-col sm:flex-row gap-2 border-t border-border pt-2.5">
                <a
                  href={selectedOffice.directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-11 flex-1 items-center justify-center text-center gap-1.5 rounded-xl bg-accent py-2 text-xs font-semibold text-white transition-colors hover:bg-accent"
                >
                  <Navigation className="size-3.5" />
                  <span>Open in Google Maps</span>
                  <ExternalLink className="size-3 opacity-80" />
                </a>

                <a
                  href={`tel:${selectedOffice.phone}`}
                  className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border bg-surface-secondary px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-surface-secondary"
                >
                  Call Desk
                </a>
              </div>
            </div>
          </div>
        </div>
      </Card>
    </section>
  );
}
