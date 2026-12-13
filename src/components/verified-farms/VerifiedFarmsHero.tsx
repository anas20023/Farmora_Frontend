"use client";

import Link from "next/link";

import type { VerifiedFarmsDirectoryStats } from "@/types/verified-farms";

interface VerifiedFarmsHeroProps {
  stats: VerifiedFarmsDirectoryStats;
  onExploreClick?: () => void;
}

export default function VerifiedFarmsHero({
  stats,
  onExploreClick,
}: VerifiedFarmsHeroProps) {
  const handleScrollToCatalogue = () => {
    if (onExploreClick) {
      onExploreClick();
      return;
    }
    const element = document.getElementById("farms-catalogue");
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <section className="directory">
      <div>
        <h1>Verified Farms</h1>
        <p>Find a farm by district, crop or soil type.</p>
        <div className="mt-4 flex flex-wrap items-center gap-5 text-sm font-semibold">
          <button type="button" className="rounded bg-accent px-4 py-3 text-accent-foreground" onClick={handleScrollToCatalogue}>Find a farm</button>
          <Link href="/marketplace" className="underline underline-offset-4">Browse Marketplace</Link>
        </div>
      </div>
      <dl>
        <div><dt>Farms</dt><dd>{stats.totalFarms.toLocaleString()}</dd></div>
        <div><dt>Registered Farmers</dt><dd>{stats.registeredFarmers.toLocaleString()}</dd></div>
        <div><dt>Active Plots</dt><dd>{stats.activeCropPlots.toLocaleString()}</dd></div>
        <div><dt>Acreage Monitored</dt><dd>{stats.monitoredAcreage}</dd></div>
      </dl>
    </section>
  );
}
