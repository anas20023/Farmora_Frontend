"use client";

import Image from "next/image";
import { MapPin } from "lucide-react";
import type { VerifiedFarmItem } from "@/types/farms";
import ShareLinkButton from "@/components/common/ShareLinkButton";

interface FarmCardProps {
  farm: VerifiedFarmItem;
  onSelectFarm: (farm: VerifiedFarmItem) => void;
}

export default function FarmCard({ farm, onSelectFarm }: FarmCardProps) {
  return (
    <div data-ui="true" className="produce-card flex flex-col text-foreground">
      {/* Farm Image */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted/20">
        <Image
          src={farm.image}
          alt={farm.name}
          fill
          sizes="(max-width: 768px) 100vw, 33vw"
          className="object-cover"
        />
        <div className="absolute top-2.5 left-2.5 rounded bg-surface/90 px-2.5 py-1 text-sm font-semibold text-accent">
          {farm.badge.label}
        </div>
      </div>

      <div className="p-4 flex flex-1 flex-col justify-between">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-lg font-bold text-foreground">
              {farm.name}
            </h3>
            <span className="text-sm text-muted">
              Rating {farm.rating.score}
            </span>
          </div>

          <div className="mt-1 flex items-center gap-1 text-sm text-muted">
            <MapPin aria-hidden="true" className="size-3.5 shrink-0 text-accent" />
            <span>{farm.location}</span>
          </div>

          <div className="mt-3 space-y-1.5 text-sm bg-surface-secondary/40 p-2.5 rounded">
            <div className="flex flex-wrap justify-between gap-2">
              <span className="text-muted">Soil Profile:</span>
              <span className="font-medium text-foreground">{farm.soilComposition}</span>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <span className="text-muted">Active Harvests:</span>
              <span className="font-medium text-foreground">{farm.activeHarvests}</span>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <span className="text-muted">Node Status:</span>
              <span className="font-medium text-accent">{farm.telemetry.statusText}</span>
            </div>
          </div>
        </div>

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => onSelectFarm(farm)}
            className="min-w-0 flex-1 rounded border border-border bg-surface py-2 text-sm font-semibold text-foreground transition-colors hover:bg-surface-secondary"
          >
            Farm Details
          </button>
          <ShareLinkButton
            title={farm.name}
            url={`/farms?farm=${encodeURIComponent(farm.id)}`}
          />
        </div>
      </div>
    </div>
  );
}
