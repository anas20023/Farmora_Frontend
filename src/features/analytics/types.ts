/**
 * Typed analytics contract.
 *
 * These interfaces mirror the backend responses in
 * `Farmora_Backend/src/services/analytics.service.ts` exactly. The previous
 * `AnalyticsReport = Record<string, any>` hid the real shape from both the
 * compiler and the chart components, which is why the analytics view could
 * only render raw tables.
 */

export interface AnalyticsQueryParams {
    from?: string;
    to?: string;
    groupBy?: 'day' | 'month';
}

export interface AnalyticsRange {
    from: string | null;
    to: string | null;
    groupBy?: 'day' | 'month';
}

/** One point on a sales/spend time series. */
export interface SalesTimeSeriesPoint {
    /** `YYYY-MM-DD` when grouped by day, `YYYY-MM` when grouped by month. */
    period: string;
    orderCount: number;
    grossRevenueMinor: number;
    grossRevenue: number;
    commissionMinor: number;
    commission: number;
    netRevenueMinor: number;
    netRevenue: number;
    deliveryFeeMinor: number;
    deliveryFee: number;
}

/** A buyer's spend series — the same shape with buyer-specific names. */
export interface SpendTimeSeriesPoint {
    period: string;
    orderCount: number;
    subtotalMinor: number;
    subtotal: number;
    deliveryFeeMinor: number;
    deliveryFee: number;
    totalMinor: number;
    total: number;
}

/** Crop performance aggregated per crop + unit. */
export interface CropUnitPerformance {
    cropName: string;
    unit: string;
    totalQuantity: number;
    orderCount: number;
    grossRevenueMinor: number;
    grossRevenue: number;
    avgUnitPriceMinor: number;
    avgUnitPrice: number;
}

export interface InventoryByUnit {
    unit: string;
    activeListings: number;
    availableQuantity: number;
    listedQuantity: number;
}

/** Shared financial summary used by the farmer and admin reports. */
export interface FinancialSummary {
    totalPlacedOrders: number;
    committedPaidOrders: number;
    realizedDeliveredOrders: number;
    committedGrossSalesMinor: number;
    committedGrossSales: number;
    realizedGrossSalesMinor: number;
    realizedGrossSales: number;
    platformCommissionMinor: number;
    platformCommission: number;
    farmerNetRevenueMinor: number;
    farmerNetRevenue: number;
    deliveryFeesCollectedMinor: number;
    deliveryFeesCollected: number;
    currency: 'BDT';
}

export interface FarmerAnalyticsReport {
    scope: { farmerId?: string; scope?: 'ALL_FARMERS' };
    range: AnalyticsRange;
    operations: {
        activeFarmsCount: number;
        activeCropCyclesCount: number;
        activeInventoryByUnit: InventoryByUnit[];
    };
    summary: FinancialSummary;
    timeSeries: SalesTimeSeriesPoint[];
    cropPerformanceByUnit: CropUnitPerformance[];
}

export interface BuyerAnalyticsReport {
    customerId: string;
    range: AnalyticsRange;
    summary: {
        totalOrders: number;
        paidCommittedSpendMinor: number;
        paidCommittedSpend: number;
        deliveredSpendMinor: number;
        deliveredSpend: number;
        deliveryFeesPaidMinor: number;
        deliveryFeesPaid: number;
        currency: 'BDT';
        statusBreakdown: Record<string, number>;
    };
    spendTimeSeries: SpendTimeSeriesPoint[];
    purchasedCropsByUnit: CropUnitPerformance[];
    topFarmers: Array<{
        farmerId: string;
        farmerName: string;
        orderCount: number;
        totalSpentMinor: number;
        totalSpent: number;
    }>;
}

export interface AdminAnalyticsReport {
    range: AnalyticsRange;
    summary: FinancialSummary & {
        averageOrderSubtotalMinor: number;
        averageOrderSubtotal: number;
    };
    queues: {
        pendingFarmerVerifications: number;
        pendingBuyerVerifications: number;
        ordersByStatus: Record<string, number>;
        listingsByStatus: Record<string, number>;
        disputesByStatus: Record<string, number>;
    };
    timeSeries: SalesTimeSeriesPoint[];
    topCropsByUnit: CropUnitPerformance[];
}

/**
 * A sustainability indicator.
 *
 * `value` is `null` when the underlying metric is genuinely unavailable —
 * the backend marks these explicitly rather than fabricating a zero.
 */
export interface SustainabilityIndicator {
    key: string;
    label: string;
    value: number | null;
    unit?: string | null;
    quality?: 'MEASURED' | 'DERIVED' | 'UNAVAILABLE';
    description?: string | null;
}

export interface SustainabilityAnalyticsReport {
    range: { from: string | null; to: string | null };
    indicators: SustainabilityIndicator[];
}

/**
 * Union of every analytics report. The overview pages narrow it by role.
 */
export type AnalyticsReport =
    | FarmerAnalyticsReport
    | BuyerAnalyticsReport
    | AdminAnalyticsReport
    | SustainabilityAnalyticsReport;

/** Discriminates the farmer report from the buyer/admin ones. */
export function isFarmerReport(
    report: AnalyticsReport,
): report is FarmerAnalyticsReport {
    return 'operations' in report;
}

/** Discriminates the buyer report. */
export function isBuyerReport(
    report: AnalyticsReport,
): report is BuyerAnalyticsReport {
    return 'spendTimeSeries' in report;
}

/** Discriminates the admin report. */
export function isAdminReport(
    report: AnalyticsReport,
): report is AdminAnalyticsReport {
    return 'queues' in report;
}

/** Discriminates the sustainability report. */
export function isSustainabilityReport(
    report: AnalyticsReport,
): report is SustainabilityAnalyticsReport {
    return 'indicators' in report;
}
