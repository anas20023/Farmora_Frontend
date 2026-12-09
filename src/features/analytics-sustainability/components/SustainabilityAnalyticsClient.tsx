'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { Card } from '@heroui/react';
import { ArrowLeft, Info, Leaf } from 'lucide-react';
import {
    EmptyState,
    ForbiddenState,
    LoadingSkeleton,
    RetryableError,
    StatusBadge,
} from '@/components/common/feedback';
import { useBffQuery } from '@/hooks/useBffQuery';
import { getSustainabilityAnalytics } from '@/features/analytics-sustainability/api';
import { getDefaultDateRange } from '@/features/analytics-sustainability/schemas';
import { AccessibleDataTable } from './AccessibleDataTable';
import { DateRangeFilter } from './DateRangeFilter';

const QUALITY_TONE: Record<string, 'success' | 'warning' | 'default'> = {
    MEASURED: 'success',
    PROXY: 'warning',
    UNAVAILABLE: 'default',
};

export function SustainabilityAnalyticsClient() {
    const [filters, setFilters] = useState<{ from: string; to: string }>(() =>
        getDefaultDateRange(),
    );

    const fetcher = useCallback(
        (signal: AbortSignal) => getSustainabilityAnalytics(filters, signal),
        [filters],
    );

    const { data, isLoading, error, errorStatus, refetch } =
        useBffQuery(fetcher);
    const indicators = data?.indicators ?? [];

    return (
        <div className="space-y-6">
            <div>
                <Link
                    href="/dashboard/admin/analytics"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-foreground mb-2"
                >
                    <ArrowLeft className="size-3.5" />
                    <span>Back to Platform Analytics</span>
                </Link>

                <div className="pb-2 border-b border-border/60">
                    <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground flex items-center gap-2">
                        <Leaf className="size-6 text-accent" />
                        <span>SDG & Sustainability Indicators</span>
                    </h1>
                    <p className="text-sm text-muted">
                        Participation, productivity, and sustainability indicators labeled by empirical evidence quality (`MEASURED`, `PROXY`, or `UNAVAILABLE`). Missing datasets are never fabricated.
                    </p>
                </div>
            </div>

            <DateRangeFilter
                from={filters.from}
                to={filters.to}
                showGroupBy={false}
                onApply={(next) => setFilters({ from: next.from, to: next.to })}
            />

            {isLoading ? (
                <LoadingSkeleton
                    variant="cards"
                    count={4}
                    label="Loading sustainability indicators"
                />
            ) : errorStatus === 403 ? (
                <ForbiddenState
                    title="Sustainability indicators restricted"
                    description="Only administrators can access platform-wide SDG analytics."
                    backHref="/dashboard"
                    backLabel="Return to Dashboard"
                />
            ) : error ? (
                <RetryableError
                    title="Unable to load sustainability indicators"
                    message={error}
                    onRetry={refetch}
                />
            ) : indicators.length === 0 ? (
                <EmptyState
                    title="No sustainability indicators reported"
                    description="Check back once delivered transactions or verified farm metrics are recorded for this window."
                    icon={<Leaf className="size-6 text-accent" />}
                />
            ) : (
                <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {indicators.map((item, idx) => {
                            const isUnavailable =
                                item.quality === 'UNAVAILABLE' ||
                                item.value === null ||
                                item.value === undefined;
                            return (
                                <Card
                                    key={item.id ?? `${item.indicator}-${idx}`}
                                    variant="default"
                                    className="border border-border bg-surface"
                                >
                                    <Card.Content className="p-5 space-y-3 text-xs">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <h2 className="font-display text-base font-bold text-foreground">
                                                {item.indicator}
                                            </h2>
                                            <StatusBadge
                                                status={item.quality}
                                                label={item.quality}
                                                tone={
                                                    QUALITY_TONE[
                                                        item.quality
                                                    ] ?? 'default'
                                                }
                                            />
                                        </div>

                                        <p className="font-display text-2xl font-bold font-mono text-foreground">
                                            {isUnavailable ? (
                                                <span className="text-base font-sans text-muted">
                                                    Unavailable (no verified source data)
                                                </span>
                                            ) : (
                                                <>
                                                    {item.value}{' '}
                                                    {item.unit ? (
                                                        <span className="text-sm font-normal text-muted">
                                                            {item.unit}
                                                        </span>
                                                    ) : null}
                                                </>
                                            )}
                                        </p>

                                        <p className="text-muted leading-relaxed">
                                            {item.definition}
                                        </p>

                                        <div className="rounded border border-border/60 bg-surface-secondary/40 p-2.5 text-[11px] text-muted flex items-start gap-1.5">
                                            <Info className="size-3.5 shrink-0 text-accent mt-0.5" />
                                            <div>
                                                <strong>Coverage: </strong>
                                                {item.coverage}
                                                {item.note
                                                    ? ` · ${item.note}`
                                                    : ''}
                                            </div>
                                        </div>
                                    </Card.Content>
                                </Card>
                            );
                        })}
                    </div>

                    <Card
                        variant="default"
                        className="border border-border bg-surface"
                    >
                        <Card.Header className="px-5 pt-4 pb-2 border-b border-border/60">
                            <Card.Title className="font-display text-base font-bold text-foreground">
                                Indicators Summary Table
                            </Card.Title>
                        </Card.Header>
                        <Card.Content className="p-5">
                            <AccessibleDataTable
                                caption="Sustainability indicators summary"
                                rows={indicators}
                                getRowKey={(row, i) =>
                                    row.id ?? `${row.indicator}-${i}`
                                }
                                columns={[
                                    {
                                        key: 'indicator',
                                        header: 'Indicator',
                                        render: (row) => (
                                            <span className="font-semibold text-foreground">
                                                {row.indicator}
                                            </span>
                                        ),
                                    },
                                    {
                                        key: 'quality',
                                        header: 'Evidence Quality',
                                        render: (row) => (
                                            <StatusBadge
                                                status={row.quality}
                                                label={row.quality}
                                                tone={
                                                    QUALITY_TONE[row.quality] ??
                                                    'default'
                                                }
                                            />
                                        ),
                                    },
                                    {
                                        key: 'coverage',
                                        header: 'Coverage',
                                        render: (row) => (
                                            <span className="text-muted">
                                                {row.coverage}
                                            </span>
                                        ),
                                    },
                                    {
                                        key: 'value',
                                        header: 'Value',
                                        align: 'right',
                                        render: (row) => (
                                            <span className="font-mono font-bold text-foreground">
                                                {row.quality === 'UNAVAILABLE' ||
                                                row.value === null
                                                    ? 'Unavailable'
                                                    : `${row.value}${row.unit ? ` ${row.unit}` : ''}`}
                                            </span>
                                        ),
                                    },
                                ]}
                            />
                        </Card.Content>
                    </Card>
                </div>
            )}
        </div>
    );
}
