'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Card } from '@heroui/react';
import { ArrowRight, Layers, MapPin, Sprout } from 'lucide-react';
import { StatusBadge } from '@/components/common/feedback';
import { formatAreaM2 } from '@/features/farms-plots/schemas';
import type { FarmRecord } from '@/features/farms-plots/types';

interface FarmCardProps {
    farm: FarmRecord;
}

export function FarmCard({ farm }: FarmCardProps) {
    const primaryImage = farm.images?.[0];
    const allocatedM2 = farm.allocatedPlotAreaM2 ?? 0;
    const allocationPercent =
        farm.areaM2 > 0
            ? Math.min(100, Math.round((allocatedM2 / farm.areaM2) * 100))
            : 0;

    return (
        <article className="h-full">
            <Card
                variant="default"
                className="h-full flex flex-col overflow-hidden border border-border bg-surface hover:border-accent/40 transition-colors"
            >
                <div className="relative aspect-[16/9] w-full bg-surface-secondary">
                    {primaryImage ? (
                        <Image
                            src={primaryImage.url}
                            alt={farm.name}
                            fill
                            sizes="(max-width: 768px) 100vw, 33vw"
                            className="object-cover"
                        />
                    ) : (
                        <div className="flex h-full w-full items-center justify-center text-muted">
                            <Sprout className="size-8" aria-hidden="true" />
                        </div>
                    )}
                    <div className="absolute top-2.5 right-2.5">
                        <StatusBadge status={farm.verificationStatus} />
                    </div>
                </div>

                <Card.Content className="flex flex-1 flex-col p-4 space-y-3">
                    <div>
                        <h2 className="font-display text-lg font-bold text-foreground line-clamp-1">
                            {farm.name}
                        </h2>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
                            <MapPin className="size-3.5 text-accent shrink-0" />
                            <span className="truncate">{farm.location}</span>
                        </p>
                    </div>

                    <p className="text-xs text-muted line-clamp-2 leading-relaxed flex-1">
                        {farm.description}
                    </p>

                    <div className="grid grid-cols-2 gap-2 rounded-md border border-border/60 bg-surface-secondary/40 p-2.5 text-xs">
                        <div>
                            <span className="block text-[10px] text-muted uppercase">
                                Total Area
                            </span>
                            <span className="font-semibold text-foreground">
                                {formatAreaM2(farm.areaM2)}
                            </span>
                        </div>
                        <div>
                            <span className="block text-[10px] text-muted uppercase">
                                Soil Type
                            </span>
                            <span className="font-semibold text-foreground truncate block">
                                {farm.soilType}
                            </span>
                        </div>
                    </div>

                    <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px] text-muted">
                            <span className="flex items-center gap-1">
                                <Layers className="size-3 text-accent" />
                                Plot Allocation ({farm.plotsCount ?? 0} plots)
                            </span>
                            <span className="font-semibold text-foreground">
                                {allocationPercent}%
                            </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-secondary">
                            <div
                                className="h-full rounded-full bg-accent transition-all"
                                style={{ width: `${allocationPercent}%` }}
                            />
                        </div>
                    </div>
                </Card.Content>

                <Card.Footer className="px-4 pb-4 pt-0">
                    <Link
                        href={`/dashboard/farmer/farms/${farm.id}`}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded bg-accent px-3 py-2 text-xs font-semibold text-accent-foreground hover:bg-accent-hover transition-colors"
                    >
                        <span>Manage Farm & Plots</span>
                        <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                </Card.Footer>
            </Card>
        </article>
    );
}
