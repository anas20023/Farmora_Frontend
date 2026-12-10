'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { BarChart3, Loader2, RefreshCw } from 'lucide-react';
import {
    getAdminAnalytics,
    getCustomerAnalytics,
    getFarmerAnalytics,
    getSustainabilityAnalytics,
} from '@/features/analytics/api';
import type {
    AdminAnalyticsReport,
    AnalyticsQueryParams,
    BuyerAnalyticsReport,
    FarmerAnalyticsReport,
    SustainabilityAnalyticsReport,
} from '@/features/analytics/types';
import { formatBdtMinor } from '@/lib/api/contracts';
import {
    BreakdownBarChart,
    BreakdownPieChart,
    OrderVolumeChart,
    RevenueTrendChart,
} from './charts';
import {
    countUnavailableIndicators,
    toBreakdown,
    toCropPerformance,
    toIndicatorData,
    toInventoryBreakdown,
    toQueueData,
    toSpendTrendData,
    toTrendData,
} from './chart-data';
import { ChartCard, ChartEmptyState } from './chart-primitives';

export type OverviewRole = 'admin' | 'farmer' | 'buyer';

/**
 * Role-aware analytics panel for the overview pages.
 *
 * The overview page is the single home for both the summary metrics and the
 * analytics charts, so this component owns the date-range controls and the
 * chart layout for every role.
 */

function StatTile({
    label,
    value,
    hint,
    tone = 'default',
}: {
    label: string;
    value: string;
    hint?: string;
    tone?: 'default' | 'positive';
}) {
    return (
        <div className="rounded border border-border bg-surface px-4 py-3">
            <div className="text-[11px] font-medium text-muted">{label}</div>
            <div
                className={`mt-1 font-display text-xl font-bold ${
                    tone === 'positive'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-foreground'
                }`}
            >
                {value}
            </div>
            {hint ? (
                <div className="mt-0.5 text-[11px] text-muted">{hint}</div>
            ) : null}
        </div>
    );
}

function AnalyticsControls({
    groupBy,
    setGroupBy,
    from,
    setFrom,
    to,
    setTo,
    onApply,
}: {
    groupBy: 'day' | 'month';
    setGroupBy: (value: 'day' | 'month') => void;
    from: string;
    setFrom: (value: string) => void;
    to: string;
    setTo: (value: string) => void;
    onApply: () => void;
}) {
    return (
        <div className="flex flex-wrap items-center gap-2 text-xs">
            <input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                aria-label="From date"
                className="rounded border border-border bg-surface px-2.5 py-1.5 text-foreground"
            />
            <input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                aria-label="To date"
                className="rounded border border-border bg-surface px-2.5 py-1.5 text-foreground"
            />
            <select
                value={groupBy}
                onChange={(e) =>
                    setGroupBy(e.target.value as 'day' | 'month')
                }
                aria-label="Group by"
                className="rounded border border-border bg-surface px-2.5 py-1.5 text-foreground"
            >
                <option value="day">Daily</option>
                <option value="month">Monthly</option>
            </select>
            <button
                type="button"
                onClick={onApply}
                className="inline-flex cursor-pointer items-center gap-1 rounded bg-accent px-3 py-1.5 font-semibold text-accent-foreground hover:opacity-90"
            >
                <RefreshCw className="size-3.5" />
                <span>Apply</span>
            </button>
        </div>
    );
}

function FarmerAnalyticsSection({
    report,
}: {
    report: FarmerAnalyticsReport;
}) {
    const trend = useMemo(() => toTrendData(report.timeSeries), [report.timeSeries]);
    const crops = useMemo(
        () => toCropPerformance(report.cropPerformanceByUnit, 8),
        [report.cropPerformanceByUnit],
    );
    const inventory = useMemo(
        () => toInventoryBreakdown(report.operations.activeInventoryByUnit),
        [report.operations.activeInventoryByUnit],
    );

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <StatTile
                    label="Realized Revenue"
                    value={formatBdtMinor(report.summary.realizedGrossSalesMinor)}
                    tone="positive"
                    hint={`${report.summary.realizedDeliveredOrders} delivered orders`}
                />
                <StatTile
                    label="Net After Commission"
                    value={formatBdtMinor(report.summary.farmerNetRevenueMinor)}
                    tone="positive"
                    hint="Realized minus platform commission"
                />
                <StatTile
                    label="Orders Placed"
                    value={report.summary.totalPlacedOrders.toLocaleString('en-BD')}
                    hint={`${report.summary.committedPaidOrders} paid`}
                />
                <StatTile
                    label="Active Farms"
                    value={report.operations.activeFarmsCount.toLocaleString('en-BD')}
                    hint={`${report.operations.activeCropCyclesCount} active crop cycles`}
                />
            </div>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                <RevenueTrendChart
                    title="Revenue Trend"
                    subtitle="Realized sales by period"
                    data={trend}
                    series={[
                        { key: 'grossMinor', name: 'Gross sales' },
                        { key: 'netMinor', name: 'Net revenue' },
                    ]}
                />
                <OrderVolumeChart
                    title="Order Volume"
                    subtitle="Realized orders by period"
                    data={trend}
                />
            </div>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                <BreakdownBarChart
                    title="Top Crops by Revenue"
                    subtitle="Realized crop performance"
                    data={crops.map((c) => ({
                        name: c.name,
                        value: c.revenueMinor,
                    }))}
                    valueLabel="Revenue"
                    moneyMinor
                    emptyMessage="No realized crop sales in this period."
                />
                <BreakdownBarChart
                    title="Active Inventory by Unit"
                    subtitle="Available versus listed quantity"
                    data={inventory.map((i) => ({
                        name: i.unit,
                        value: i.available,
                    }))}
                    valueLabel="Available"
                    emptyMessage="No active listings in this period."
                />
            </div>
        </div>
    );
}

function BuyerAnalyticsSection({ report }: { report: BuyerAnalyticsReport }) {
    const trend = useMemo(
        () => toSpendTrendData(report.spendTimeSeries),
        [report.spendTimeSeries],
    );
    const crops = useMemo(
        () => toCropPerformance(report.purchasedCropsByUnit, 8),
        [report.purchasedCropsByUnit],
    );
    const statuses = useMemo(
        () => toBreakdown(report.summary.statusBreakdown),
        [report.summary.statusBreakdown],
    );

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <StatTile
                    label="Total Spend"
                    value={formatBdtMinor(report.summary.paidCommittedSpendMinor)}
                    tone="positive"
                    hint="Paid and committed"
                />
                <StatTile
                    label="Delivered Spend"
                    value={formatBdtMinor(report.summary.deliveredSpendMinor)}
                    hint="Realized on delivery"
                />
                <StatTile
                    label="Delivery Fees"
                    value={formatBdtMinor(report.summary.deliveryFeesPaidMinor)}
                    hint="Across all paid orders"
                />
                <StatTile
                    label="Orders"
                    value={report.summary.totalOrders.toLocaleString('en-BD')}
                    hint="Placed in this period"
                />
            </div>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                <RevenueTrendChart
                    title="Spend Trend"
                    subtitle="Your spend by period"
                    data={trend}
                    series={[
                        { key: 'totalMinor', name: 'Total spend' },
                        { key: 'feeMinor', name: 'Delivery fees' },
                    ]}
                />
                <BreakdownPieChart
                    title="Orders by Status"
                    subtitle="How your orders are progressing"
                    data={statuses}
                    emptyMessage="No orders in this period."
                />
            </div>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                <BreakdownBarChart
                    title="Top Purchased Crops"
                    subtitle="By spend"
                    data={crops.map((c) => ({
                        name: c.name,
                        value: c.revenueMinor,
                    }))}
                    valueLabel="Spend"
                    moneyMinor
                    emptyMessage="No purchases in this period."
                />
                <BreakdownBarChart
                    title="Top Farmers"
                    subtitle="By total spend"
                    data={report.topFarmers.slice(0, 8).map((f) => ({
                        name: f.farmerName,
                        value: f.totalSpentMinor,
                    }))}
                    valueLabel="Spend"
                    moneyMinor
                    emptyMessage="No farmer purchases in this period."
                />
            </div>
        </div>
    );
}

function AdminAnalyticsSection({
    report,
    sustainability,
}: {
    report: AdminAnalyticsReport;
    sustainability: SustainabilityAnalyticsReport | null;
}) {
    const trend = useMemo(() => toTrendData(report.timeSeries), [report.timeSeries]);
    const crops = useMemo(
        () => toCropPerformance(report.topCropsByUnit, 8),
        [report.topCropsByUnit],
    );
    const orderStatuses = useMemo(
        () => toBreakdown(report.queues.ordersByStatus),
        [report.queues.ordersByStatus],
    );
    const listingStatuses = useMemo(
        () => toBreakdown(report.queues.listingsByStatus),
        [report.queues.listingsByStatus],
    );
    const queues = useMemo(() => toQueueData(report), [report]);

    const indicatorRows = sustainability
        ? toIndicatorData(sustainability.indicators)
        : [];
    const unavailable = sustainability
        ? countUnavailableIndicators(sustainability.indicators)
        : 0;

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <StatTile
                    label="Platform GMV"
                    value={formatBdtMinor(report.summary.realizedGrossSalesMinor)}
                    tone="positive"
                    hint="Realized gross sales"
                />
                <StatTile
                    label="Commission Earned"
                    value={formatBdtMinor(report.summary.platformCommissionMinor)}
                    tone="positive"
                    hint={`Avg order ${formatBdtMinor(report.summary.averageOrderSubtotalMinor)}`}
                />
                <StatTile
                    label="Farmer Net Payout"
                    value={formatBdtMinor(report.summary.farmerNetRevenueMinor)}
                    hint={`${report.summary.realizedDeliveredOrders} delivered orders`}
                />
                <StatTile
                    label="Delivery Fees"
                    value={formatBdtMinor(report.summary.deliveryFeesCollectedMinor)}
                    hint={`${report.summary.totalPlacedOrders} orders placed`}
                />
            </div>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                <RevenueTrendChart
                    title="Platform GMV Trend"
                    subtitle="Realized gross sales by period"
                    data={trend}
                    series={[
                        { key: 'grossMinor', name: 'Gross sales' },
                        { key: 'feeMinor', name: 'Delivery fees' },
                    ]}
                />
                <OrderVolumeChart
                    title="Order Volume"
                    subtitle="Realized orders by period"
                    data={trend}
                />
            </div>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                <BreakdownPieChart
                    title="Orders by Status"
                    subtitle="Current platform order mix"
                    data={orderStatuses}
                    emptyMessage="No orders in this period."
                />
                <BreakdownPieChart
                    title="Listings by Status"
                    subtitle="Current listing mix"
                    data={listingStatuses}
                    emptyMessage="No listings yet."
                />
            </div>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                <BreakdownBarChart
                    title="Pending Work Queues"
                    subtitle="Items awaiting administrator action"
                    data={queues}
                    valueLabel="Pending"
                    emptyMessage="No pending queues."
                />
                <BreakdownBarChart
                    title="Top Crops by GMV"
                    subtitle="Realized crop performance"
                    data={crops.map((c) => ({
                        name: c.name,
                        value: c.revenueMinor,
                    }))}
                    valueLabel="Revenue"
                    moneyMinor
                    emptyMessage="No realized sales in this period."
                />
            </div>

            {sustainability ? (
                <ChartCard
                    title="Sustainability Indicators"
                    subtitle={
                        unavailable > 0
                            ? `${unavailable} indicator${unavailable === 1 ? '' : 's'} could not be measured and are excluded`
                            : 'Measured and derived platform indicators'
                    }
                >
                    {indicatorRows.length === 0 ? (
                        <ChartEmptyState message="No sustainability indicators could be measured for this period." />
                    ) : (
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {indicatorRows.map((indicator) => (
                                <div
                                    key={indicator.name}
                                    className="rounded border border-border/60 bg-surface-secondary/30 px-4 py-3"
                                >
                                    <div className="text-[11px] text-muted">
                                        {indicator.name}
                                    </div>
                                    <div className="mt-1 font-display text-lg font-bold text-foreground">
                                        {indicator.value}
                                        {indicator.unit ? (
                                            <span className="ml-1 text-xs font-medium text-muted">
                                                {indicator.unit}
                                            </span>
                                        ) : null}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                    <div className="sr-only" aria-hidden="true">
                        Sustainability indicators
                    </div>
                </ChartCard>
            ) : null}
        </div>
    );
}

export function OverviewAnalytics({ role }: { role: OverviewRole }) {
    const [groupBy, setGroupBy] = useState<'day' | 'month'>('day');
    const [from, setFrom] = useState('');
    const [to, setTo] = useState('');
    const [farmerReport, setFarmerReport] = useState<FarmerAnalyticsReport | null>(null);
    const [buyerReport, setBuyerReport] = useState<BuyerAnalyticsReport | null>(null);
    const [adminReport, setAdminReport] = useState<AdminAnalyticsReport | null>(null);
    const [sustainability, setSustainability] =
        useState<SustainabilityAnalyticsReport | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Fetches the role's report and stores it. Every setState happens after an
    // await, so the effect body below never performs a synchronous setState.
    const fetchReport = async (
        signal: AbortSignal | undefined,
        params: AnalyticsQueryParams,
    ) => {
        if (role === 'admin') {
            const [adm, sust] = await Promise.all([
                getAdminAnalytics(params, signal),
                getSustainabilityAnalytics(params, signal),
            ]);
            setAdminReport(adm);
            setSustainability(sust);
        } else if (role === 'farmer') {
            setFarmerReport(await getFarmerAnalytics(params, signal));
        } else {
            setBuyerReport(await getCustomerAnalytics(params, signal));
        }
    };

    const buildParams = useCallback((): AnalyticsQueryParams => {
        return {
            groupBy,
            ...(from ? { from } : {}),
            ...(to ? { to } : {}),
        };
    }, [groupBy, from, to]);

    useEffect(() => {
        const controller = new AbortController();

        const run = async () => {
            try {
                await fetchReport(controller.signal, buildParams());
            } catch (err) {
                if ((err as { name?: string })?.name === 'AbortError') return;
                setError(
                    err instanceof Error
                        ? err.message
                        : 'Failed to load analytics',
                );
            } finally {
                setLoading(false);
            }
        };

        void run();
        return () => controller.abort();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [role, groupBy]);

    const load = async () => {
        setLoading(true);
        setError(null);
        try {
            await fetchReport(undefined, buildParams());
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Failed to load analytics',
            );
        } finally {
            setLoading(false);
        }
    };

    const hasReport =
        role === 'admin'
            ? adminReport !== null
            : role === 'farmer'
              ? farmerReport !== null
              : buyerReport !== null;

    return (
        <div className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent">
                        <BarChart3 className="size-4" />
                        <span>ANALYTICS</span>
                    </div>
                    <h2 className="mt-1 font-display text-lg font-bold text-foreground">
                        {role === 'admin'
                            ? 'Platform Performance'
                            : role === 'farmer'
                              ? 'Sales & Crop Performance'
                              : 'Spending & Order Performance'}
                    </h2>
                </div>
                <AnalyticsControls
                    groupBy={groupBy}
                    setGroupBy={setGroupBy}
                    from={from}
                    setFrom={setFrom}
                    to={to}
                    setTo={setTo}
                    onApply={() => load()}
                />
            </div>

            {error ? (
                <div className="rounded border border-danger/40 bg-danger/5 px-4 py-3 text-xs text-danger">
                    {error}
                </div>
            ) : null}

            {loading ? (
                <div className="flex items-center justify-center gap-2 py-12 text-xs text-muted">
                    <Loader2 className="size-4 animate-spin" />
                    <span>Loading analytics...</span>
                </div>
            ) : !hasReport ? (
                <ChartEmptyState message="Analytics are unavailable right now." />
            ) : role === 'farmer' && farmerReport ? (
                <FarmerAnalyticsSection report={farmerReport} />
            ) : role === 'buyer' && buyerReport ? (
                <BuyerAnalyticsSection report={buyerReport} />
            ) : role === 'admin' && adminReport ? (
                <AdminAnalyticsSection
                    report={adminReport}
                    sustainability={sustainability}
                />
            ) : null}
        </div>
    );
}
