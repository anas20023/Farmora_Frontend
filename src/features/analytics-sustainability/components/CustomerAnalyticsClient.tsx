'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { Card } from '@heroui/react';
import { Heart, Package, ShoppingBag, Truck, Wallet } from 'lucide-react';
import {
    ForbiddenState,
    LoadingSkeleton,
    RetryableError,
} from '@/components/common/feedback';
import { useBffQuery } from '@/hooks/useBffQuery';
import { formatBdtMinor } from '@/lib/api/contracts';
import { getCustomerAnalytics } from '@/features/analytics-sustainability/api';
import { getDefaultDateRange } from '@/features/analytics-sustainability/schemas';
import type { AnalyticsGroupBy } from '@/features/analytics-sustainability/types';
import { AccessibleDataTable } from './AccessibleDataTable';
import { BarChartCard } from './BarChartCard';
import { DateRangeFilter } from './DateRangeFilter';
import { MetricCard } from './MetricCard';

export function CustomerAnalyticsClient() {
    const [filters, setFilters] = useState<{
        from: string;
        to: string;
        groupBy: AnalyticsGroupBy;
    }>(() => ({
        ...getDefaultDateRange(),
        groupBy: 'week',
    }));

    const fetcher = useCallback(
        (signal: AbortSignal) => getCustomerAnalytics(filters, signal),
        [filters],
    );

    const { data, isLoading, error, errorStatus, refetch } =
        useBffQuery(fetcher);

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-2 border-b border-border/60">
                <div>
                    <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
                        Buyer Spending & Procurement Insights
                    </h1>
                    <p className="text-sm text-muted">
                        Review realized spending across delivered orders, separate delivery fees, and top farms or crop categories.
                    </p>
                </div>
                <Link
                    href="/dashboard/buyer/orders"
                    className="inline-flex h-9 items-center justify-center rounded-md border border-border bg-surface px-4 text-xs font-semibold text-foreground hover:bg-surface-secondary"
                >
                    View Order History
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
                    label="Loading buyer analytics"
                />
            ) : errorStatus === 403 ? (
                <ForbiddenState
                    title="Buyer analytics restricted"
                    description="Only customer accounts can access personal purchase analytics."
                    backHref="/dashboard"
                    backLabel="Return to Dashboard"
                />
            ) : error || !data ? (
                <RetryableError
                    title="Unable to load buyer analytics"
                    message={error ?? 'Analytics data unavailable.'}
                    onRetry={refetch}
                />
            ) : (
                <div className="space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <MetricCard
                            label="Total Net Spending"
                            value={
                                data.totalSpending
                                    ? formatBdtMinor(
                                          data.totalSpending.amountMinor,
                                      )
                                    : null
                            }
                            subtitle="Delivered non-refunded orders"
                            icon={<Wallet className="size-4 text-accent" />}
                            accentTone="accent"
                        />
                        <MetricCard
                            label="Produce Spending"
                            value={
                                data.productSpending
                                    ? formatBdtMinor(
                                          data.productSpending.amountMinor,
                                      )
                                    : null
                            }
                            subtitle="Direct farm produce value"
                            icon={
                                <ShoppingBag className="size-4 text-success" />
                            }
                            accentTone="success"
                        />
                        <MetricCard
                            label="Delivery Fees Paid"
                            value={
                                data.deliverySpending
                                    ? formatBdtMinor(
                                          data.deliverySpending.amountMinor,
                                      )
                                    : null
                            }
                            subtitle="Separate logistics total"
                            icon={<Truck className="size-4 text-muted" />}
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
                            icon={<Package className="size-4 text-accent" />}
                        />
                    </div>

                    <BarChartCard
                        title="Spending Over Time"
                        description="Delivered procurement spend grouped by period."
                        valueColumnHeader="Spending (BDT)"
                        labelColumnHeader="Period"
                        data={data.spendingSeries.map((pt, idx) => ({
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
                                <Card.Title className="font-display text-base font-bold text-foreground flex items-center gap-2">
                                    <Heart className="size-4 text-accent" />
                                    <span>Favorite Verified Farms</span>
                                </Card.Title>
                                <Card.Description className="text-xs text-muted">
                                    Ranked by delivered purchase count.
                                </Card.Description>
                            </Card.Header>
                            <Card.Content className="p-5">
                                <AccessibleDataTable
                                    caption="Favorite farms by delivered purchases"
                                    rows={data.favoriteFarms}
                                    getRowKey={(row) => row.farmId}
                                    columns={[
                                        {
                                            key: 'farm',
                                            header: 'Farm',
                                            render: (row) => (
                                                <div>
                                                    <Link
                                                        href={`/farms/${row.farmId}`}
                                                        className="font-semibold text-accent hover:underline"
                                                    >
                                                        {row.farmName}
                                                    </Link>
                                                    {row.location ? (
                                                        <span className="block text-[11px] text-muted">
                                                            {row.location}
                                                        </span>
                                                    ) : null}
                                                </div>
                                            ),
                                        },
                                        {
                                            key: 'orders',
                                            header: 'Deliveries',
                                            align: 'right',
                                            render: (row) => (
                                                <span className="font-mono">
                                                    {row.deliveredOrderCount}
                                                </span>
                                            ),
                                        },
                                        {
                                            key: 'spent',
                                            header: 'Total Spent',
                                            align: 'right',
                                            render: (row) => (
                                                <span className="font-mono font-bold text-foreground">
                                                    {formatBdtMinor(
                                                        row.totalSpent
                                                            .amountMinor,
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
                                <Card.Title className="font-display text-base font-bold text-foreground">
                                    Favorite Crop Categories
                                </Card.Title>
                                <Card.Description className="text-xs text-muted">
                                    Categories ordered most frequently across delivered shipments.
                                </Card.Description>
                            </Card.Header>
                            <Card.Content className="p-5">
                                <AccessibleDataTable
                                    caption="Favorite crop categories by delivered purchases"
                                    rows={data.favoriteCategories}
                                    getRowKey={(row) => row.category}
                                    columns={[
                                        {
                                            key: 'category',
                                            header: 'Category',
                                            render: (row) => (
                                                <span className="font-semibold text-foreground">
                                                    {row.category}
                                                </span>
                                            ),
                                        },
                                        {
                                            key: 'orders',
                                            header: 'Deliveries',
                                            align: 'right',
                                            render: (row) => (
                                                <span className="font-mono">
                                                    {row.deliveredOrderCount}
                                                </span>
                                            ),
                                        },
                                        {
                                            key: 'spent',
                                            header: 'Total Spent',
                                            align: 'right',
                                            render: (row) => (
                                                <span className="font-mono font-bold text-foreground">
                                                    {formatBdtMinor(
                                                        row.totalSpent
                                                            .amountMinor,
                                                    )}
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
