'use client';

import Image from 'next/image';
import { Calendar, Eye, EyeOff, History } from 'lucide-react';
import { EmptyState, StatusBadge } from '@/components/common/feedback';
import { getStageLabel } from '@/features/crops-cultivation/schemas';
import type { CultivationEvent } from '@/features/crops-cultivation/types';

interface CropTimelineProps {
    events: CultivationEvent[];
}

export function CropTimeline({ events }: CropTimelineProps) {
    if (events.length === 0) {
        return (
            <EmptyState
                title="No progress events logged yet"
                description="Log your first field update above to build a verifiable cultivation timeline."
                icon={<History className="size-6 text-accent" />}
            />
        );
    }

    return (
        <ol className="space-y-4">
            {events.map((event) => (
                <li
                    key={event.id}
                    className="rounded-lg border border-border bg-surface p-4 sm:p-5 space-y-3"
                >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                            <StatusBadge
                                status={event.stage}
                                label={getStageLabel(event.stage)}
                            />
                            <span
                                className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium ${
                                    event.publicVisible
                                        ? 'bg-accent/10 text-accent'
                                        : 'bg-surface-secondary text-muted'
                                }`}
                            >
                                {event.publicVisible ? (
                                    <>
                                        <Eye className="size-3" />
                                        Public on listing
                                    </>
                                ) : (
                                    <>
                                        <EyeOff className="size-3" />
                                        Private note
                                    </>
                                )}
                            </span>
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs text-muted">
                            <Calendar className="size-3.5 text-accent" />
                            {event.occurredAt}
                        </span>
                    </div>

                    <p className="text-sm text-foreground leading-relaxed">
                        {event.notes}
                    </p>

                    {event.images && event.images.length > 0 ? (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                            {event.images.map((img) => (
                                <div
                                    key={img.mediaId}
                                    className="relative aspect-[4/3] overflow-hidden rounded border border-border bg-surface-secondary"
                                >
                                    <Image
                                        src={img.url}
                                        alt={`${getStageLabel(event.stage)} photo`}
                                        fill
                                        sizes="200px"
                                        className="object-cover"
                                    />
                                </div>
                            ))}
                        </div>
                    ) : null}
                </li>
            ))}
        </ol>
    );
}
