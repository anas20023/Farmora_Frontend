import type {
    AdminAnalyticsReport,
    CropUnitPerformance,
    FarmerAnalyticsReport,
    SalesTimeSeriesPoint,
    SpendTimeSeriesPoint,
    SustainabilityIndicator,
} from '../types';

/**
 * Pure chart-data mappers.
 *
 * These turn the typed analytics reports into the flat rows Recharts
 * consumes. Keeping them pure and separate from the chart components means
 * the transformations can be regression-tested without rendering anything —
 * and keeps the "never fabricate a value" rule enforceable in one place.
 */

/** A single bucket of a status / category breakdown. */
export interface BreakdownDatum {
    name: string;
    value: number;
}

export interface TrendDatum {
    period: string;
    /** Human-readable period label, e.g. `12 Jan`. */
    label: string;
    orderCount: number;
    /** Minor units (poisha). */
    grossMinor: number;
    netMinor: number;
    feeMinor: number;
    totalMinor: number;
}

/**
 * Shortens an analytics period label for a chart axis.
 *
 * `2026-01-12` becomes `12 Jan`; `2026-01` becomes `Jan 2026`.
 */
export function formatPeriodLabel(period: string): string {
    const monthNames = [
        'Jan',
        'Feb',
        'Mar',
        'Apr',
        'May',
        'Jun',
        'Jul',
        'Aug',
        'Sep',
        'Oct',
        'Nov',
        'Dec',
    ];

    if (/^\d{4}-\d{2}$/.test(period)) {
        const year = period.slice(0, 4);
        const monthIndex = Number(period.slice(5, 7)) - 1;
        const month = monthNames[monthIndex] ?? period.slice(5, 7);
        return `${month} ${year}`;
    }

    if (/^\d{4}-\d{2}-\d{2}$/.test(period)) {
        const monthIndex = Number(period.slice(5, 7)) - 1;
        const month = monthNames[monthIndex] ?? period.slice(5, 7);
        const day = period.slice(8, 10);
        return `${day} ${month}`;
    }

    return period;
}

/**
 * Maps the farmer/admin sales time series to trend rows.
 *
 * `netMinor` is the farmer's net revenue (gross minus commission); for the
 * admin view the gross series is the platform GMV.
 */
export function toTrendData(
    series: SalesTimeSeriesPoint[],
): TrendDatum[] {
    return series.map((point) => ({
        period: point.period,
        label: formatPeriodLabel(point.period),
        orderCount: point.orderCount,
        grossMinor: point.grossRevenueMinor,
        netMinor: point.netRevenueMinor,
        feeMinor: point.deliveryFeeMinor,
        totalMinor: point.grossRevenueMinor,
    }));
}

/** Maps the buyer spend time series to trend rows. */
export function toSpendTrendData(
    series: SpendTimeSeriesPoint[],
): TrendDatum[] {
    return series.map((point) => ({
        period: point.period,
        label: formatPeriodLabel(point.period),
        orderCount: point.orderCount,
        grossMinor: point.subtotalMinor,
        netMinor: point.subtotalMinor,
        feeMinor: point.deliveryFeeMinor,
        totalMinor: point.totalMinor,
    }));
}

/**
 * Turns a status/category count map into sorted breakdown rows.
 *
 * A zero-count category is kept — showing that a queue is empty is useful
 * information for an administrator — but an entirely empty map produces no
 * rows at all, so the chart can render its empty state.
 */
export function toBreakdown(
    counts: Record<string, number>,
    order?: string[],
): BreakdownDatum[] {
    const entries = Object.entries(counts).map(([name, value]) => ({
        name,
        value: Number(value) || 0,
    }));

    if (order && order.length > 0) {
        const rank = new Map(order.map((name, index) => [name, index]));
        return entries.sort(
            (a, b) =>
                (rank.get(a.name) ?? Number.MAX_SAFE_INTEGER) -
                    (rank.get(b.name) ?? Number.MAX_SAFE_INTEGER) ||
                b.value - a.value,
        );
    }

    return entries.sort((a, b) => b.value - a.value);
}

/**
 * Maps crop performance rows to a chart-friendly shape.
 *
 * Crop names are combined with their unit so that two crops measured in
 * different units do not collide on the same axis label.
 */
export function toCropPerformance(
    rows: CropUnitPerformance[],
    limit = 8,
): Array<{
    name: string;
    cropName: string;
    unit: string;
    revenueMinor: number;
    quantity: number;
    orderCount: number;
    avgUnitPriceMinor: number;
}> {
    return rows.slice(0, limit).map((row) => ({
        name: `${row.cropName} (${row.unit})`,
        cropName: row.cropName,
        unit: row.unit,
        revenueMinor: row.grossRevenueMinor,
        quantity: row.totalQuantity,
        orderCount: row.orderCount,
        avgUnitPriceMinor: row.avgUnitPriceMinor,
    }));
}

/** Maps the farmer's inventory-by-unit rows to a breakdown. */
export function toInventoryBreakdown(
    rows: FarmerAnalyticsReport['operations']['activeInventoryByUnit'],
): Array<{ unit: string; available: number; listed: number }> {
    return rows.map((row) => ({
        unit: row.unit,
        available: row.availableQuantity,
        listed: row.listedQuantity,
    }));
}

/**
 * Maps sustainability indicators to chart rows.
 *
 * An indicator whose value is `null` is genuinely unavailable — the backend
 * marks these explicitly — so it is excluded from the chart rather than
 * plotted as a zero, which would misrepresent it.
 */
export function toIndicatorData(
    indicators: SustainabilityIndicator[],
): Array<{ name: string; value: number; unit: string | null }> {
    return indicators
        .filter((indicator): indicator is SustainabilityIndicator & { value: number } =>
            typeof indicator.value === 'number' && Number.isFinite(indicator.value),
        )
        .map((indicator) => ({
            name: indicator.label || indicator.key,
            value: indicator.value,
            unit: indicator.unit ?? null,
        }));
}

/**
 * Counts how many indicators were unavailable.
 *
 * Surfacing this keeps the chart honest: a reader can see that some metrics
 * could not be measured instead of assuming the set is complete.
 */
export function countUnavailableIndicators(
    indicators: SustainabilityIndicator[],
): number {
    return indicators.filter(
        (indicator) =>
            indicator.value === null ||
            indicator.value === undefined ||
            !Number.isFinite(indicator.value),
    ).length;
}

/** The admin's three queue counts, ready for a bar comparison. */
export function toQueueData(report: AdminAnalyticsReport): BreakdownDatum[] {
    return [
        {
            name: 'Farmer verifications',
            value: report.queues.pendingFarmerVerifications,
        },
        {
            name: 'Buyer verifications',
            value: report.queues.pendingBuyerVerifications,
        },
        {
            name: 'Open disputes',
            value:
                (report.queues.disputesByStatus.OPEN ?? 0) +
                (report.queues.disputesByStatus.IN_REVIEW ?? 0),
        },
    ];
}
