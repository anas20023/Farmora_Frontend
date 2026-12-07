'use client';

import Link from 'next/link';
import { Calendar, Edit3, Sprout } from 'lucide-react';
import { EmptyState, StatusBadge } from '@/components/common/feedback';
import { formatAreaM2 } from '@/features/farms-plots/schemas';
import type { PlotRecord } from '@/features/farms-plots/types';

interface PlotTableProps {
    farmId: string;
    plots: PlotRecord[];
    onAddPlotClick?: () => void;
}

export function PlotTable({ farmId, plots, onAddPlotClick }: PlotTableProps) {
    if (plots.length === 0) {
        return (
            <EmptyState
                title="No plots divided on this farm yet"
                description="Divide your farm into named plots (e.g. Plot A-1, Plot B-4) to assign crop cycles and track cultivation."
                icon={<Sprout className="size-6 text-accent" />}
                action={
                    onAddPlotClick ? (
                        <button
                            type="button"
                            onClick={onAddPlotClick}
                            className="rounded bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground hover:bg-accent-hover transition-colors"
                        >
                            Add First Plot
                        </button>
                    ) : undefined
                }
            />
        );
    }

    return (
        <div className="space-y-3">
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto rounded-lg border border-border bg-surface">
                <table className="w-full text-left text-xs">
                    <thead className="border-b border-border bg-surface-secondary/60 text-muted uppercase tracking-wider text-[11px]">
                        <tr>
                            <th scope="col" className="px-4 py-3 font-semibold">
                                Plot ID
                            </th>
                            <th scope="col" className="px-4 py-3 font-semibold">
                                Area
                            </th>
                            <th scope="col" className="px-4 py-3 font-semibold">
                                Active Crop
                            </th>
                            <th scope="col" className="px-4 py-3 font-semibold">
                                Planting / Expected Harvest
                            </th>
                            <th scope="col" className="px-4 py-3 font-semibold">
                                Status
                            </th>
                            <th
                                scope="col"
                                className="px-4 py-3 font-semibold text-right"
                            >
                                Actions
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border/70">
                        {plots.map((plot) => (
                            <tr
                                key={plot.id}
                                className="hover:bg-surface-secondary/30 transition-colors"
                            >
                                <td className="px-4 py-3 font-semibold text-foreground">
                                    {plot.code}
                                </td>
                                <td className="px-4 py-3 text-foreground">
                                    {formatAreaM2(plot.areaM2)}
                                </td>
                                <td className="px-4 py-3">
                                    {plot.currentCycle ? (
                                        <Link
                                            href={`/dashboard/farmer/crops?cycleId=${encodeURIComponent(plot.currentCycle.id)}`}
                                            className="font-medium text-accent hover:underline"
                                        >
                                            {plot.currentCycle.cropName}
                                            {plot.currentCycle.variety
                                                ? ` (${plot.currentCycle.variety})`
                                                : ''}
                                        </Link>
                                    ) : (
                                        <span className="text-muted">
                                            No active cycle
                                        </span>
                                    )}
                                </td>
                                <td className="px-4 py-3 text-muted">
                                    {plot.currentCycle ? (
                                        <span className="inline-flex items-center gap-1.5">
                                            <Calendar className="size-3.5 text-accent" />
                                            <span>
                                                {plot.currentCycle.plantingDate} →{' '}
                                                {plot.currentCycle.expectedHarvestDate}
                                            </span>
                                        </span>
                                    ) : (
                                        '—'
                                    )}
                                </td>
                                <td className="px-4 py-3">
                                    <StatusBadge status={plot.status} />
                                </td>
                                <td className="px-4 py-3 text-right">
                                    <Link
                                        href={`/dashboard/farmer/farms/${farmId}/plots/${plot.id}`}
                                        className="inline-flex items-center gap-1 rounded border border-border px-2.5 py-1 text-xs font-medium text-foreground hover:bg-surface-secondary transition-colors"
                                    >
                                        <Edit3 className="size-3" />
                                        <span>Manage</span>
                                    </Link>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Mobile Cards */}
            <div className="grid grid-cols-1 gap-3 md:hidden">
                {plots.map((plot) => (
                    <div
                        key={plot.id}
                        className="rounded-lg border border-border bg-surface p-4 space-y-2.5 text-xs"
                    >
                        <div className="flex items-center justify-between">
                            <span className="font-display text-base font-bold text-foreground">
                                {plot.code}
                            </span>
                            <StatusBadge status={plot.status} />
                        </div>
                        <div className="text-muted">
                            Area:{' '}
                            <span className="font-semibold text-foreground">
                                {formatAreaM2(plot.areaM2)}
                            </span>
                        </div>
                        {plot.currentCycle ? (
                            <div className="rounded bg-surface-secondary/50 p-2.5 space-y-1">
                                <Link
                                    href={`/dashboard/farmer/crops?cycleId=${encodeURIComponent(plot.currentCycle.id)}`}
                                    className="font-semibold text-accent hover:underline block"
                                >
                                    {plot.currentCycle.cropName}
                                </Link>
                                <div className="text-[11px] text-muted">
                                    {plot.currentCycle.plantingDate} →{' '}
                                    {plot.currentCycle.expectedHarvestDate}
                                </div>
                            </div>
                        ) : (
                            <div className="text-muted">No active crop cycle</div>
                        )}
                        <div className="pt-1 flex justify-end">
                            <Link
                                href={`/dashboard/farmer/farms/${farmId}/plots/${plot.id}`}
                                className="inline-flex items-center gap-1 rounded border border-border px-3 py-1.5 font-medium text-foreground hover:bg-surface-secondary"
                            >
                                <Edit3 className="size-3" />
                                <span>Manage Plot</span>
                            </Link>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
