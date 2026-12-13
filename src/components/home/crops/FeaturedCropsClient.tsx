"use client";

import { useState } from "react";
import type { CropItem, FeaturedCropsSectionData } from "@/types/crops";
import Link from "next/link";
import CropCard from "./CropCard";
import PreOrderModal from "./PreOrderModal";

interface FeaturedCropsClientProps {
  data: FeaturedCropsSectionData;
}

export default function FeaturedCropsClient({
  data,
}: FeaturedCropsClientProps) {
  const { crops } = data;
  const [preOrderCrop, setPreOrderCrop] = useState<CropItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleOpenPreOrder = (crop: CropItem) => {
    setPreOrderCrop(crop);
    setIsModalOpen(true);
  };

  return (
    <section id="crops" aria-labelledby="featured-crops-heading">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <h2 id="featured-crops-heading">Seasonal crops</h2>
          <Link className="font-medium text-accent hover:underline" href="/marketplace">Browse Marketplace</Link>
        </div>
        <div className="grid gap-x-5 gap-y-10 sm:grid-cols-2 xl:grid-cols-4">
          {crops.slice(0, 4).map(crop => (
            <CropCard key={crop.id} crop={crop} onPreOrder={handleOpenPreOrder} />
          ))}
        </div>
      </div>

      {isModalOpen && <PreOrderModal
        crop={preOrderCrop}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setPreOrderCrop(null);
        }}
      />}
    </section>
  );
}
