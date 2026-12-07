'use client';

import { useCallback } from 'react';
import Link from 'next/link';
import { Card } from '@heroui/react';
import { ArrowLeft, Calendar, Sprout } from 'lucide-react';
import {
    ForbiddenState,
    LoadingSkeleton,
    RetryableError,
    StatusBadge,
} from '@/components/common/feedback';
import { useBffQuery } from '@/hooks/useBffQuery';
import { getMyFarm, getPlot } from '@/features/farms-plots/api';
import { formatAreaM2 } from '@/features/farms-plots/schemas';
import { PlotForm } from './PlotForm';

interface PlotDetailClientProps {
    farmId: string;
    plotId: string;
}

export function PlotDetailClient({ farmId, plotId }: PlotDetailClientProps) {
    const fetchFarm = useCallback(
        (signal: AbortSignal) => getMyFarm(farmId, signal),
        [farmId],
    );
    const fetchPlot = useCallback(
        (signal: AbortSignal) => getPlot(plotId, signal),
        [plotId],
    );

    const farmQuery = useBffQuery(fetchFarm);
    const plotQuery = useBffQuery(fetchPlot);

    const farm = farmQuery.data;
    const plot = plotQuery.data;

    if (plotQuery.isLoading || farmQuery.isLoading) {
        return <LoadingSkeleton variant="detail" label="Loading plot details" />;
    }

    if (plotQuery.errorStatus === 403 || farmQuery.errorStatus === 403) {
        return (
            <ForbiddenState
                title="Plot access restricted"
                description="You do not have permission to view or edit this plot."
                backHref={`/dashboard/farmer/farms/${farmId}`}
                backLabel="Back to Farm"
            />
        );
    }

    if (plotQuery.error || !plot) {
        return (
            <RetryableError
                title="Unable to load plot"
                message={plotQuery.error ?? 'Plot not found.'}
                onRetry={() => {
                    plotQuery.refetch();
                    farmQuery.refetch();
                }}
            />
        );
    }

    const remainingM2 = farm
        ? Math.max(
              0,
              farm.remainingAreaM2 ??
                  farm.areaM2 - (farm.allocatedPlotAreaM2 ?? plot.areaM2),
          )
        : plot.areaM2;

    return (
        <div className="space-y-6">
            <div>
                <Link
                    href={`/dashboard/farmer/farms/${farmId}`}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-foreground mb-2"
                >
                    <ArrowLeft className="size-3.5" />
                    <span>Back to {farm?.name ?? 'Farm'}</span>
                </Link>
                <div className="flex flex-wrap items-center gap-3">
                    <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
                        Plot {plot.code}
                    </h1>
                    <StatusBadge status={plot.status} />
                </div>
                <p className="text-sm text-muted mt-1">
                    Allocated area: {formatAreaM2(plot.areaM2)}
                </p>
            </div>

            {/* Active Crop Cycle Card */}
            <Card variant="default" className="border border-border bg-surface">
                <Card.Header className="px-5 pt-5 pb-2">
                    <Card.Title className="text-base font-semibold text-foreground flex items-center gap-2">
                        <Sprout className="size-4 text-accent" />
                        <span>Current Cultivation Cycle</span>
                    </Card.Title>
                </Card.Header>
                <Card.Content className="px-5 pb-5">
                    {plot.currentCycle ? (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-md border border-border/60 bg-surface-secondary/40 p-4 text-xs">
                            <div className="space-y-1">
                                <div className="font-display text-base font-bold text-foreground">
                                    {plot.currentCycle.cropName}
                                    {plot.currentCycle.variety
                                        ? ` (${plot.currentCycle.variety})`
                                        : ''}
                                </div>
                                <div className="flex items-center gap-2 text-muted">
                                    <Calendar className="size-3.5 text-accent" />
                                    <span>
                                        Planted: {plot.currentCycle.plantingDate} · Expected Harvest:{' '}
                                        {plot.currentCycle.expectedHarvestDate}
                                    </span>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <StatusBadge status={plot.currentCycle.stage} />
                                <Link
                                    href={`/dashboard/farmer/crops?cycleId=${encodeURIComponent(plot.currentCycle.id)}`}
                                    className="rounded bg-accent px-3 py-1.5 font-semibold text-accent-foreground hover:bg-accent-hover transition-colors"
                                >
                                    View Cycle
                                </Link>
                            </div>
                        </div>
                    ) : (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-md border border-dashed border-border p-4 text-xs text-muted">
                            <span>
                                No active crop cycle on this plot yet. Start cultivating by adding a crop cycle.
                            </span>
                            <Link
                                href={`/dashboard/farmer/crops?plotId=${encodeURIComponent(plot.id)}`}
                                className="inline-flex items-center justify-center rounded bg-accent px-3 py-1.5 font-semibold text-accent-foreground hover:bg-accent-hover transition-colors shrink-0"
                            >
                                Assign Crop Cycle
                            </Link>
                        </div>
                    )}
                </Card.Content>
            </Card>

            {/* Plot Editor */}
            <PlotForm
                farmId={farmId}
                remainingAreaM2={remainingM2}
                initialPlot={plot}
                onSuccess={(updated) => {
                    plotQuery.setData(updated);
                    farmQuery.refetch();
                }}
            />
        </div>
    );
}
