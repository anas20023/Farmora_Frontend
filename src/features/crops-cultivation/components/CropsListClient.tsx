'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { Card } from '@heroui/react';
import Image from 'next/image';
import { ArrowRight, Calendar, Plus, Sprout, Wheat } from 'lucide-react';
import {
    EmptyState,
    ForbiddenState,
    LoadingSkeleton,
    RetryableError,
    StatusBadge,
} from '@/components/common/feedback';
import { useBffQuery } from '@/hooks/useBffQuery';
import { formatAreaM2, getMyFarms } from '@/features/farms-plots';
import { getMyCropCycles } from '@/features/crops-cultivation/api';
import {
    CULTIVATION_STAGES,
    getStageLabel,
} from '@/features/crops-cultivation/schemas';

interface CropsListClientProps {
    initialPlotId?: string;
}

export function CropsListClient({ initialPlotId }: CropsListClientProps) {
    const [statusFilter, setStatusFilter] = useState<string>('ALL');
    const [stageFilter, setStageFilter] = useState<string>('ALL');

    const fetchCycles = useCallback(
        (signal: AbortSignal) =>
            getMyCropCycles(
                {
                    status: statusFilter,
                    stage: stageFilter,
                    plotId: initialPlotId,
                },
                signal,
            ),
        [statusFilter, stageFilter, initialPlotId],
    );

    const fetchFarms = useCallback((signal: AbortSignal) => getMyFarms(signal), []);

    const cyclesQuery = useBffQuery(fetchCycles);
    const farmsQuery = useBffQuery(fetchFarms);

    const cycles = cyclesQuery.data ?? [];
    const farms = farmsQuery.data ?? [];

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border/60">
                <div>
                    <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
                        Crops & Cultivation
                    </h1>
                    <p className="text-sm text-muted">
                        Track active crop cycles across the 7 SRS cultivation stages, log field photos, and confirm harvests.
                    </p>
                </div>

                {initialPlotId ? (
                    <Link
                        href={`/dashboard/farmer/plots/${initialPlotId}/crops/new`}
                        className="inline-flex items-center gap-1.5 rounded bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground hover:bg-accent-hover transition-colors"
                    >
                        <Plus className="size-3.5" />
                        <span>Add Crop to Selected Plot</span>
                    </Link>
                ) : (
                    <Link
                        href="/dashboard/farmer/farms"
                        className="inline-flex items-center gap-1.5 rounded border border-border bg-surface px-3 py-2 text-xs font-semibold text-foreground hover:bg-surface-secondary transition-colors"
                    >
                        <Sprout className="size-3.5 text-accent" />
                        <span>Select Plot in Farms</span>
                    </Link>
                )}
            </div>

            {/* Filters */}
            <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-surface p-3 sm:p-4">
                <div className="flex items-center gap-2 text-xs">
                    <label htmlFor="cycle-status-filter" className="font-semibold text-muted">
                        Status:
                    </label>
                    <select
                        id="cycle-status-filter"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="rounded border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:border-accent focus:outline-none"
                    >
                        <option value="ALL">All Statuses</option>
                        <option value="ACTIVE">Active</option>
                        <option value="HARVESTED">Harvested</option>
                        <option value="ARCHIVED">Archived</option>
                    </select>
                </div>

                <div className="flex items-center gap-2 text-xs">
                    <label htmlFor="cycle-stage-filter" className="font-semibold text-muted">
                        Stage:
                    </label>
                    <select
                        id="cycle-stage-filter"
                        value={stageFilter}
                        onChange={(e) => setStageFilter(e.target.value)}
                        className="rounded border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:border-accent focus:outline-none"
                    >
                        <option value="ALL">All 7 Stages</option>
                        {CULTIVATION_STAGES.map((stage) => (
                            <option key={stage.key} value={stage.key}>
                                {stage.label}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {cyclesQuery.isLoading ? (
                <LoadingSkeleton variant="cards" count={3} label="Loading crop cycles" />
            ) : cyclesQuery.errorStatus === 403 ? (
                <ForbiddenState
                    title="Crop cycles restricted"
                    description="Only approved or enrolled farmer accounts can manage crop cultivation cycles."
                    backHref="/dashboard/farmer"
                    backLabel="Back to Farmer Console"
                />
            ) : cyclesQuery.error ? (
                <RetryableError
                    title="Unable to load crop cycles"
                    message={cyclesQuery.error}
                    onRetry={cyclesQuery.refetch}
                />
            ) : cycles.length === 0 ? (
                <EmptyState
                    title="No crop cycles found"
                    description={
                        initialPlotId
                            ? 'This plot has no matching crop cycles yet. Add a crop cycle to begin tracking cultivation.'
                            : 'Select a plot from one of your registered farms to start tracking a crop cycle.'
                    }
                    icon={<Wheat className="size-6 text-accent" />}
                    action={
                        initialPlotId ? (
                            <Link
                                href={`/dashboard/farmer/plots/${initialPlotId}/crops/new`}
                                className="inline-flex items-center gap-1.5 rounded bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground hover:bg-accent-hover transition-colors"
                            >
                                <Plus className="size-3.5" />
                                <span>Start Crop Cycle</span>
                            </Link>
                        ) : farms.length > 0 ? (
                            <Link
                                href={`/dashboard/farmer/farms/${farms[0].id}`}
                                className="inline-flex items-center gap-1.5 rounded bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground hover:bg-accent-hover transition-colors"
                            >
                                <span>Open {farms[0].name} Plots</span>
                                <ArrowRight className="size-3.5" />
                            </Link>
                        ) : (
                            <Link
                                href="/dashboard/farmer/farms/new"
                                className="inline-flex items-center gap-1.5 rounded bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground hover:bg-accent-hover transition-colors"
                            >
                                <span>Register a Farm First</span>
                            </Link>
                        )
                    }
                />
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {cycles.map((cycle) => (
                        <article key={cycle.id} className="h-full">
                            <Card
                                variant="default"
                                className="h-full flex flex-col border border-border bg-surface hover:border-accent/40 transition-colors"
                            >
                                <Card.Content className="flex flex-1 flex-col p-5 space-y-3">
                                    {cycle.imageUrls?.length ? (
                                        <div className="relative aspect-[16/9] overflow-hidden rounded-md border border-border/60 bg-surface-secondary">
                                            <Image
                                                src={cycle.imageUrls[cycle.imageUrls.length - 1]}
                                                alt={`${cycle.cropName} crop photo`}
                                                fill
                                                sizes="(max-width: 768px) 100vw, 33vw"
                                                className="object-cover"
                                            />
                                        </div>
                                    ) : null}
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <span className="text-[10px] font-bold uppercase tracking-wider text-accent">
                                                {cycle.category}
                                            </span>
                                            <h2 className="font-display text-lg font-bold text-foreground">
                                                {cycle.cropName}
                                            </h2>
                                            {cycle.variety ? (
                                                <p className="text-xs text-muted">
                                                    Variety: {cycle.variety}
                                                </p>
                                            ) : null}
                                        </div>
                                        <StatusBadge status={cycle.status} />
                                    </div>

                                    <div className="rounded-md border border-border/60 bg-surface-secondary/40 p-3 space-y-1.5 text-xs">
                                        <div className="flex items-center justify-between">
                                            <span className="text-muted">Current Stage:</span>
                                            <span className="font-semibold text-accent">
                                                {getStageLabel(cycle.stage)}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <span className="text-muted">Cultivated Area:</span>
                                            <span className="font-semibold text-foreground">
                                                {formatAreaM2(cycle.areaM2)}
                                            </span>
                                        </div>
                                        {cycle.plotCode ? (
                                            <div className="flex items-center justify-between">
                                                <span className="text-muted">Plot:</span>
                                                <span className="font-semibold text-foreground">
                                                    {cycle.plotCode}
                                                    {cycle.farmName ? ` · ${cycle.farmName}` : ''}
                                                </span>
                                            </div>
                                        ) : null}
                                    </div>

                                    <div className="flex items-center gap-1.5 text-xs text-muted pt-1">
                                        <Calendar className="size-3.5 text-accent shrink-0" />
                                        <span>
                                            {cycle.plantingDate} → {cycle.expectedHarvestDate}
                                        </span>
                                    </div>
                                </Card.Content>

                                <Card.Footer className="px-5 pb-5 pt-0">
                                    <Link
                                        href={`/dashboard/farmer/crops/${cycle.id}`}
                                        className="inline-flex w-full items-center justify-center gap-1.5 rounded bg-accent px-3 py-2 text-xs font-semibold text-accent-foreground hover:bg-accent-hover transition-colors"
                                    >
                                        <span>Open Cultivation Log</span>
                                        <ArrowRight className="size-3.5" />
                                    </Link>
                                </Card.Footer>
                            </Card>
                        </article>
                    ))}
                </div>
            )}
        </div>
    );
}
