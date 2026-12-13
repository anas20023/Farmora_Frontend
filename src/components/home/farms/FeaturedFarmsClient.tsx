"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { FeaturedFarmsSectionData, VerifiedFarmItem } from "@/types/farms";
import FarmCard from "./FarmCard";
import FarmProfileModal from "./FarmProfileModal";

interface FeaturedFarmsClientProps {
  data: FeaturedFarmsSectionData;
}

export default function FeaturedFarmsClient({
  data,
}: FeaturedFarmsClientProps) {
  const { farms } = data;
  const [selectedFarm, setSelectedFarm] = useState<VerifiedFarmItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleSelectFarm = (farm: VerifiedFarmItem) => {
    setSelectedFarm(farm);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedFarm(null);
  };

  return (
    <section
      id="farms"
      aria-labelledby="featured-farms-heading"
      className="relative w-full bg-background py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-10">
          <div>
            <h2
              id="featured-farms-heading"
              className="font-display text-3xl sm:text-4xl font-bold text-foreground"
            >
              Meet the farmers
            </h2>
            <p className="mt-2 text-base text-muted max-w-2xl">
              Check where each farm grows its crops and see what is ready to harvest.
            </p>
          </div>

          <Link
            href="/farms"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
          >
            <span>All farms</span>
            <ArrowRight className="size-4" />
          </Link>
        </div>

        {/* Farm Cards Grid */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {farms.map((farm) => (
            <FarmCard
              key={farm.id}
              farm={farm}
              onSelectFarm={handleSelectFarm}
            />
          ))}
        </div>
      </div>

      <FarmProfileModal
        farm={selectedFarm}
        isOpen={isModalOpen}
        onClose={handleCloseModal}
      />
    </section>
  );
}
