'use client';

import { useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import {
    ForbiddenState,
    LoadingSkeleton,
    RetryableError,
} from '@/components/common/feedback';
import { useBffQuery } from '@/hooks/useBffQuery';
import { getPlot } from '@/features/farms-plots';
import { CropForm } from './CropForm';

interface NewCropCycleClientProps {
    plotId: string;
}

export function NewCropCycleClient({ plotId }: NewCropCycleClientProps) {
    const router = useRouter();
    const fetchPlot = useCallback(
        (signal: AbortSignal) => getPlot(plotId, signal),
        [plotId],
    );
    const { data: plot, isLoading, error, errorStatus, refetch } =
        useBffQuery(fetchPlot);

    if (isLoading) {
        return <LoadingSkeleton variant="detail" label="Loading plot details" />;
    }

    if (errorStatus === 403) {
        return (
            <ForbiddenState
                title="Plot access restricted"
                description="Only the farm owner can start a crop cycle on this plot."
                backHref="/dashboard/farmer/farms"
                backLabel="Back to My Farms"
            />
        );
    }

    if (error || !plot) {
        return (
            <RetryableError
                title="Unable to load plot"
                message={error ?? 'Plot not found.'}
                onRetry={refetch}
            />
        );
    }

    return (
        <div className="space-y-6">
            <div>
                <Link
                    href={`/dashboard/farmer/farms/${plot.farmId}/plots/${plot.id}`}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-foreground mb-2"
                >
                    <ArrowLeft className="size-3.5" />
                    <span>Back to Plot {plot.code}</span>
                </Link>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
                    Add Crop Cycle
                </h1>
                <p className="text-sm text-muted">
                    Assign a crop variety, planting timeline, and cultivation inputs to Plot {plot.code}.
                </p>
            </div>

            {plot.currentCycle ? (
                <div
                    role="alert"
                    className="rounded-lg border border-warning/40 bg-warning/10 p-4 text-xs text-foreground flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                    <span>
                        Plot <strong>{plot.code}</strong> already has an active crop cycle ({plot.currentCycle.cropName}). Only one active cycle per plot is allowed.
                    </span>
                    <Link
                        href={`/dashboard/farmer/crops/${plot.currentCycle.id}`}
                        className="rounded bg-accent px-3 py-1.5 font-semibold text-accent-foreground hover:bg-accent-hover shrink-0"
                    >
                        View Active Cycle
                    </Link>
                </div>
            ) : (
                <CropForm
                    plotId={plot.id}
                    plotCode={plot.code}
                    plotAreaM2={plot.areaM2}
                    onSuccess={(created) => {
                        router.push(`/dashboard/farmer/crops/${created.id}`);
                    }}
                    onCancel={() =>
                        router.push(
                            `/dashboard/farmer/farms/${plot.farmId}/plots/${plot.id}`,
                        )
                    }
                />
            )}
        </div>
    );
}
