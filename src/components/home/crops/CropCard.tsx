"use client";

import Image from "next/image";
import type { CropItem } from "@/types/crops";
import ShareLinkButton from "@/components/common/ShareLinkButton";

interface CropCardProps {
  crop: CropItem;
  onPreOrder: (crop: CropItem) => void;
}

export default function CropCard({
  crop,
  onPreOrder,
}: CropCardProps) {
  return (
    <article className="produce-card flex flex-col gap-3 pb-4">
      <div className="relative aspect-[5/4] overflow-hidden bg-surface-secondary">
        <Image src={crop.image} alt={crop.title} fill sizes="(max-width:640px) 100vw, (max-width:1280px) 50vw, 300px" className="object-cover" />
      </div>
      <div className="mx-4 flex flex-wrap justify-between gap-2 text-sm">
        <span>{crop.stage.label}</span>
        <strong>৳{crop.price} {crop.unit}</strong>
      </div>
      <h3 className="mx-4 text-xl font-semibold">{crop.title}</h3>
      <p className="mx-4 text-sm text-muted">{crop.location} · {crop.harvestDate}</p>
      <div className="mx-4 mt-auto flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={() => onPreOrder(crop)}
          className="rounded bg-surface-secondary px-5 py-3 text-sm font-semibold hover:bg-surface-tertiary">
          Pre-Order
        </button>
        <ShareLinkButton title={crop.title} url={`/marketplace/${encodeURIComponent(crop.id)}`} />
      </div>
    </article>
  );
}
