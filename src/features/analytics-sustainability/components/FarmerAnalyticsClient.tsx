'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { Card } from '@heroui/react';
import {
    BadgePercent,
    Banknote,
    PackageCheck,
    Sprout,
    Star,
    TrendingUp,
} from 'lucide-react';
import {
    ForbiddenState,
    LoadingSkeleton,
    RetryableError,
} from '@/components/common/feedback';
import { useBffQuery } from '@/hooks/useBffQuery';
import { formatBdtMinor } from '@/lib/api/contracts';
import { getFarmerAnalytics } from '@/features/analytics-sustainability/api';
import { getDefaultDateRange } from '@/features/analytics-sustainability/schemas';
import type { AnalyticsGroupBy } from '@/features/analytics-sustainability/types';
import { AccessibleDataTable } from './AccessibleDataTable';
import { BarChartCard } from './BarChartCard';
import { DateRangeFilter } from './DateRangeFilter';
import { MetricCard } from './MetricCard';

export function FarmerAnalyticsClient() {
    const [filters, setFilters] = useState<{
        from: string;
        to: string;
        groupBy: AnalyticsGroupBy;
    }>(() => ({
        ...getDefaultDateRange(),
        groupBy: 'week',
    }));

    const fetcher = useCallback(
        (signal: AbortSignal) => getFarmerAnalytics(filters, signal),
        [filters],
    );

    const { data, isLoading, error, errorStatus, refetch } =
        useBffQuery(fetcher);

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-2 border-b border-border/60">
                <div>
                    <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
                        Producer Analytics & Yield History
                    </h1>
                    <p className="text-sm text-muted">
                        Realized delivered sales, commission deductions, weighted unit pricing by crop, actual harvest yields, and customer ratings.
                    </p>
                </div>
                <Link
                    href="/dashboard/farmer/revenue"
                    className="inline-flex h-9 items-center justify-center rounded-md border border-border bg-surface px-4 text-xs font-semibold text-foreground hover:bg-surface-secondary"
                >
                    View Order Revenue Ledger
                </Link>
            </div>

            <DateRangeFilter
                from={filters.from}
                to={filters.to}
                groupBy={filters.groupBy}
                showGroupBy
                onApply={(next) =>
                    setFilters({
                        from: next.from,
                        to: next.to,
                        groupBy: next.groupBy ?? 'week',
                    })
                }
            />

            {isLoading ? (
                <LoadingSkeleton
                    variant="detail"
                    label="Loading farmer analytics"
                />
            ) : errorStatus === 403 ? (
                <ForbiddenState
                    title="Producer analytics restricted"
                    description="Only verified farmer accounts can view producer performance metrics."
                    backHref="/dashboard"
                    backLabel="Return to Dashboard"
                />
            ) : error || !data ? (
                <RetryableError
                    title="Unable to load producer analytics"
                    message={error ?? 'Analytics summary is temporarily unavailable.'}
                    onRetry={refetch}
                />
            ) : (
                <div className="space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
                        <MetricCard
                            label="Realized Gross Sales"
                            value={
                                data.grossProductRevenue
                                    ? formatBdtMinor(
                                          data.grossProductRevenue.amountMinor,
                                      )
                                    : data.totalSales
                                      ? formatBdtMinor(
                                            data.totalSales.amountMinor,
                                        )
                                      : null
                            }
                            subtitle="Delivered non-refunded produce"
                            icon={<TrendingUp className="size-4 text-accent" />}
                            accentTone="accent"
                        />
                        <MetricCard
                            label="Farmer Net Revenue"
                            value={
                                data.netFarmerRevenue
                                    ? formatBdtMinor(
                                          data.netFarmerRevenue.amountMinor,
                                      )
                                    : null
                            }
                            subtitle="After platform commission"
                            icon={<Banknote className="size-4 text-success" />}
                            accentTone="success"
                        />
                        <MetricCard
                            label="Platform Commission"
                            value={
                                data.platformCommission
                                    ? formatBdtMinor(
                                          data.platformCommission.amountMinor,
                                      )
                                    : null
                            }
                            subtitle="Snapshotted at checkout"
                            icon={<BadgePercent className="size-4 text-muted" />}
                        />
                        <MetricCard
                            label="Delivered Orders"
                            value={
                                data.deliveredOrderCount !== null
                                    ? String(data.deliveredOrderCount)
                                    : null
                            }
                            subtitle={`Placed orders: ${
                                data.placedOrderCount !== null
                                    ? data.placedOrderCount
                                    : 'No data'
                            }`}
                            icon={
                                <PackageCheck className="size-4 text-accent" />
                            }
                        />
                        <MetricCard
                            label="Delivery Fees"
                            value={
                                data.deliveryFeesCollected
                                    ? formatBdtMinor(
                                          data.deliveryFeesCollected.amountMinor,
                                      )
                                    : null
                            }
                            subtitle="Reported separately"
                        />
                        <MetricCard
                            label="Customer Rating"
                            value={
                                data.averageRating !== null
                                    ? `${data.averageRating.toFixed(1)} ★`
                                    : null
                            }
                            subtitle={
                                data.totalRatings !== null
                                    ? `${data.totalRatings} visible ratings`
                                    : 'Visible delivered reviews'
                            }
                            icon={<Star className="size-4 text-amber-500" />}
                        />
                    </div>

                    <BarChartCard
                        title="Realized Revenue Trend"
                        description="Delivered product sales over selected time intervals (excluding refunded amounts and delivery charges)."
                        valueColumnHeader="Net / Gross Revenue (BDT)"
                        labelColumnHeader="Period"
                        data={data.revenueSeries.map((pt, idx) => ({
                            key: `${pt.period}-${idx}`,
                            label: pt.period,
                            numericValue: pt.valueMinor ?? 0,
                            formattedValue:
                                typeof pt.valueMinor === 'number'
                                    ? formatBdtMinor(pt.valueMinor)
                                    : 'No data',
                            secondaryLabel:
                                typeof pt.orderCount === 'number'
                                    ? `${pt.orderCount} orders`
                                    : undefined,
                        }))}
                    />

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <Card
                            variant="default"
                            className="border border-border bg-surface"
                        >
                            <Card.Header className="px-5 pt-4 pb-2 border-b border-border/60">
                                <Card.Title className="font-display text-base font-bold text-foreground">
                                    Crop Performance & Weighted Average Price
                                </Card.Title>
                                <Card.Description className="text-xs text-muted">
                                    Grouped strictly by crop and measurement unit (no mixed-unit aggregation).
                                </Card.Description>
                            </Card.Header>
                            <Card.Content className="p-5">
                                <AccessibleDataTable
                                    caption="Crop performance grouped by crop and unit"
                                    rows={data.cropPerformance}
                                    getRowKey={(row, i) =>
                                        `${row.cropName}-${row.unit}-${i}`
                                    }
                                    columns={[
                                        {
                                            key: 'crop',
                                            header: 'Crop (Unit)',
                                            render: (row) => (
                                                <span className="font-semibold text-foreground">
                                                    {row.cropName} ({row.unit})
                                                </span>
                                            ),
                                        },
                                        {
                                            key: 'qty',
                                            header: 'Sold Qty',
                                            align: 'right',
                                            render: (row) => (
                                                <span className="font-mono">
                                                    {row.soldQuantity} {row.unit}
                                                </span>
                                            ),
                                        },
                                        {
                                            key: 'avg',
                                            header: 'Weighted Avg Price',
                                            align: 'right',
                                            render: (row) => (
                                                <span className="font-mono text-muted">
                                                    {formatBdtMinor(
                                                        row.weightedAvgUnitPrice
                                                            .amountMinor,
                                                    )}{' '}
                                                    / {row.unit}
                                                </span>
                                            ),
                                        },
                                        {
                                            key: 'rev',
                                            header: 'Revenue',
                                            align: 'right',
                                            render: (row) => (
                                                <span className="font-mono font-bold text-success">
                                                    {formatBdtMinor(
                                                        row.revenue.amountMinor,
                                                    )}
                                                </span>
                                            ),
                                        },
                                    ]}
                                />
                            </Card.Content>
                        </Card>

                        <Card
                            variant="default"
                            className="border border-border bg-surface"
                        >
                            <Card.Header className="px-5 pt-4 pb-2 border-b border-border/60">
                                <Card.Title className="font-display text-base font-bold text-foreground flex items-center gap-2">
                                    <Sprout className="size-4 text-accent" />
                                    <span>Confirmed Yield History</span>
                                </Card.Title>
                                <Card.Description className="text-xs text-muted">
                                    Recorded actual quantities from verified harvest events (no synthetic yield predictions).
                                </Card.Description>
                            </Card.Header>
                            <Card.Content className="p-5">
                                <AccessibleDataTable
                                    caption="Confirmed crop harvest yields"
                                    rows={data.yieldHistory}
                                    getRowKey={(row, i) =>
                                        row.cycleId ??
                                        `${row.cropName}-${row.harvestDate}-${i}`
                                    }
                                    emptyMessage="No confirmed harvest yields recorded in this date range."
                                    columns={[
                                        {
                                            key: 'date',
                                            header: 'Harvest Date',
                                            render: (row) => (
                                                <span className="font-mono text-muted">
                                                    {row.harvestDate.slice(0, 10)}
                                                </span>
                                            ),
                                        },
                                        {
                                            key: 'crop',
                                            header: 'Crop',
                                            render: (row) => (
                                                <div>
                                                    <span className="font-semibold text-foreground">
                                                        {row.cropName}
                                                    </span>
                                                    {row.farmName ? (
                                                        <span className="block text-[11px] text-muted">
                                                            {row.farmName}
                                                        </span>
                                                    ) : null}
                                                </div>
                                            ),
                                        },
                                        {
                                            key: 'qty',
                                            header: 'Actual Harvest',
                                            align: 'right',
                                            render: (row) => (
                                                <span className="font-mono font-bold text-foreground">
                                                    {row.actualQuantity}{' '}
                                                    {row.unit}
                                                </span>
                                            ),
                                        },
                                    ]}
                                />
                            </Card.Content>
                        </Card>
                    </div>
                </div>
            )}
        </div>
    );
}
