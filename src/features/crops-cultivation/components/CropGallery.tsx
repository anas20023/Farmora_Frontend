'use client';

import Image from 'next/image';
import { Camera } from 'lucide-react';
import { EmptyState } from '@/components/common/feedback';
import { getStageLabel } from '@/features/crops-cultivation/schemas';
import type { CultivationEvent } from '@/features/crops-cultivation/types';

interface CropGalleryProps {
    events: CultivationEvent[];
}

export function CropGallery({ events }: CropGalleryProps) {
    const photos = events.flatMap((event) =>
        (event.images ?? []).map((img) => ({
            mediaId: img.mediaId,
            url: img.url,
            stageLabel: getStageLabel(event.stage),
            occurredAt: event.occurredAt,
            publicVisible: event.publicVisible,
        })),
    );

    if (photos.length === 0) {
        return (
            <EmptyState
                title="No cultivation photos yet"
                description="Upload field photos inside progress events to document crop health across stages."
                icon={<Camera className="size-6 text-accent" />}
            />
        );
    }

    return (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {photos.map((photo) => (
                <figure
                    key={photo.mediaId}
                    className="overflow-hidden rounded-lg border border-border bg-surface"
                >
                    <div className="relative aspect-[4/3] w-full bg-surface-secondary">
                        <Image
                            src={photo.url}
                            alt={`${photo.stageLabel} (${photo.occurredAt})`}
                            fill
                            sizes="(max-width: 640px) 50vw, 25vw"
                            className="object-cover"
                        />
                    </div>
                    <figcaption className="p-2.5 text-xs">
                        <div className="font-semibold text-foreground truncate">
                            {photo.stageLabel}
                        </div>
                        <div className="text-[11px] text-muted">
                            {photo.occurredAt} ·{' '}
                            {photo.publicVisible ? 'Public' : 'Private'}
                        </div>
                    </figcaption>
                </figure>
            ))}
        </div>
    );
}
