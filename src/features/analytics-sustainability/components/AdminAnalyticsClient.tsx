'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { Card } from '@heroui/react';
import {
    BadgePercent,
    BarChart3,
    Leaf,
    Package,
    Sprout,
    Store,
    Users,
} from 'lucide-react';
import {
    ForbiddenState,
    LoadingSkeleton,
    RetryableError,
} from '@/components/common/feedback';
import { useBffQuery } from '@/hooks/useBffQuery';
import { formatBdtMinor } from '@/lib/api/contracts';
import { getAdminAnalytics } from '@/features/analytics-sustainability/api';
import { getDefaultDateRange } from '@/features/analytics-sustainability/schemas';
import type { AnalyticsGroupBy } from '@/features/analytics-sustainability/types';
import { AccessibleDataTable } from './AccessibleDataTable';
import { BarChartCard } from './BarChartCard';
import { DateRangeFilter } from './DateRangeFilter';
import { MetricCard } from './MetricCard';

export function AdminAnalyticsClient() {
    const [filters, setFilters] = useState<{
        from: string;
        to: string;
        groupBy: AnalyticsGroupBy;
        region: string;
    }>(() => ({
        ...getDefaultDateRange(),
        groupBy: 'week',
        region: '',
    }));

    const fetcher = useCallback(
        (signal: AbortSignal) => getAdminAnalytics(filters, signal),
        [filters],
    );

    const { data, isLoading, error, errorStatus, refetch } =
        useBffQuery(fetcher);

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-2 border-b border-border/60">
                <div>
                    <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
                        Platform Analytics & Demand Oversight
                    </h1>
                    <p className="text-sm text-muted">
                        Aggregated user participation, active inventory supply by unit, regional demand proxies, and platform commission revenue.
                    </p>
                </div>
                <Link
                    href="/dashboard/admin/sustainability"
                    className="inline-flex h-9 items-center gap-1.5 rounded-md bg-accent px-4 text-xs font-semibold text-accent-foreground hover:bg-accent-hover"
                >
                    <Leaf className="size-3.5" />
                    <span>View Sustainability Indicators</span>
                </Link>
            </div>

            <DateRangeFilter
                from={filters.from}
                to={filters.to}
                groupBy={filters.groupBy}
                region={filters.region}
                showGroupBy
                showRegion
                onApply={(next) =>
                    setFilters({
                        from: next.from,
                        to: next.to,
                        groupBy: next.groupBy ?? 'week',
                        region: next.region ?? '',
                    })
                }
            />

            {isLoading ? (
                <LoadingSkeleton
                    variant="detail"
                    label="Loading platform analytics"
                />
            ) : errorStatus === 403 ? (
                <ForbiddenState
                    title="Platform analytics restricted"
                    description="Only authorized administrators can inspect platform-wide metrics."
                    backHref="/dashboard"
                    backLabel="Return to Dashboard"
                />
            ) : error || !data ? (
                <RetryableError
                    title="Unable to load platform analytics"
                    message={error ?? 'Admin analytics unavailable.'}
                    onRetry={refetch}
                />
            ) : (
                <div className="space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <MetricCard
                            label="Total Farmers"
                            value={
                                data.totalFarmers !== null
                                    ? String(data.totalFarmers)
                                    : null
                            }
                            subtitle={`Active farms: ${
                                data.activeFarms !== null
                                    ? data.activeFarms
                                    : 'No data'
                            }`}
                            icon={<Sprout className="size-4 text-accent" />}
                        />
                        <MetricCard
                            label="Total Customers"
                            value={
                                data.totalCustomers !== null
                                    ? String(data.totalCustomers)
                                    : null
                            }
                            subtitle={`Active listings: ${
                                data.activeListings !== null
                                    ? data.activeListings
                                    : 'No data'
                            }`}
                            icon={<Users className="size-4 text-accent" />}
                        />
                        <MetricCard
                            label="Realized Product GMV"
                            value={
                                data.grossMerchandiseValue
                                    ? formatBdtMinor(
                                          data.grossMerchandiseValue
                                              .amountMinor,
                                      )
                                    : null
                            }
                            subtitle={`Delivered orders: ${
                                data.deliveredOrderCount ?? 'No data'
                            } · Placed: ${data.placedOrderCount ?? 'No data'}`}
                            icon={<Package className="size-4 text-success" />}
                            accentTone="success"
                        />
                        <MetricCard
                            label="Commission Revenue"
                            value={
                                data.platformCommissionRevenue
                                    ? formatBdtMinor(
                                          data.platformCommissionRevenue
                                              .amountMinor,
                                      )
                                    : null
                            }
                            subtitle={
                                data.deliveryFeesTotal
                                    ? `Delivery fees separate: ${formatBdtMinor(data.deliveryFeesTotal.amountMinor)}`
                                    : 'Delivery fees reported separately'
                            }
                            icon={
                                <BadgePercent className="size-4 text-accent" />
                            }
                            accentTone="accent"
                        />
                    </div>

                    <BarChartCard
                        title="Platform Revenue Series"
                        description="Realized delivered order value across the selected date window."
                        valueColumnHeader="Revenue (BDT)"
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
                        <BarChartCard
                            title="Most Popular Crops (Demand Proxy)"
                            description="Ordered quantity used as a demand proxy (grouped by crop and unit — never aggregated across mixed units)."
                            valueColumnHeader="Ordered Qty / Revenue"
                            labelColumnHeader="Crop"
                            data={data.popularCrops.map((row, idx) => ({
                                key: `${row.cropName}-${row.unit}-${idx}`,
                                label: `${row.cropName} (${row.unit})`,
                                numericValue: row.revenue.amountMinor,
                                formattedValue: `${row.orderedQuantityProxy} ${row.unit} · ${formatBdtMinor(row.revenue.amountMinor)}`,
                                secondaryLabel: `${row.orderCount} orders`,
                            }))}
                        />

                        <BarChartCard
                            title="Regional Demand Distribution"
                            description="Order activity and product value grouped by shipping district/region."
                            valueColumnHeader="Revenue"
                            labelColumnHeader="Region"
                            data={data.regionalDemand.map((row, idx) => ({
                                key: `${row.region}-${idx}`,
                                label: row.region,
                                numericValue: row.revenue.amountMinor,
                                formattedValue: formatBdtMinor(
                                    row.revenue.amountMinor,
                                ),
                                secondaryLabel: `${row.orderCount} orders`,
                            }))}
                        />
                    </div>

                    <Card
                        variant="default"
                        className="border border-border bg-surface"
                    >
                        <Card.Header className="px-5 pt-4 pb-2 border-b border-border/60">
                            <Card.Title className="font-display text-base font-bold text-foreground flex items-center gap-2">
                                <Store className="size-4 text-accent" />
                                <span>Approved Marketplace Supply Trends</span>
                            </Card.Title>
                            <Card.Description className="text-xs text-muted flex items-center gap-1.5">
                                <BarChart3 className="size-3.5 text-accent" />
                                <span>
                                    Current approved available inventory quantity grouped strictly by crop and measurement unit.
                                </span>
                            </Card.Description>
                        </Card.Header>
                        <Card.Content className="p-5">
                            <AccessibleDataTable
                                caption="Approved available listing supply by crop and unit"
                                rows={data.supplyTrends}
                                getRowKey={(row, i) =>
                                    `${row.cropName}-${row.unit}-${i}`
                                }
                                columns={[
                                    {
                                        key: 'crop',
                                        header: 'Crop',
                                        render: (row) => (
                                            <span className="font-semibold text-foreground">
                                                {row.cropName}
                                            </span>
                                        ),
                                    },
                                    {
                                        key: 'listings',
                                        header: 'Approved Listings',
                                        align: 'right',
                                        render: (row) => (
                                            <span className="font-mono">
                                                {row.listingCount}
                                            </span>
                                        ),
                                    },
                                    {
                                        key: 'supply',
                                        header: 'Available Supply',
                                        align: 'right',
                                        render: (row) => (
                                            <span className="font-mono font-bold text-accent">
                                                {row.approvedAvailableQuantity}{' '}
                                                {row.unit}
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
