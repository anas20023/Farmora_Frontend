import type { Money } from '@/lib/api/contracts';

export type AnalyticsGroupBy = 'day' | 'week' | 'month';

export interface AnalyticsQueryParams {
    from?: string;
    to?: string;
    groupBy?: AnalyticsGroupBy;
    region?: string;
}

export interface TimeSeriesPoint {
    period: string;
    valueMinor?: number | null;
    quantityValue?: string | null;
    unit?: string | null;
    orderCount?: number | null;
}

export interface CropPerformanceRow {
    cropName: string;
    unit: string;
    soldQuantity: string;
    revenue: Money;
    weightedAvgUnitPrice: Money;
    orderCount: number;
}

export interface YieldHistoryRow {
    cycleId?: string;
    cropName: string;
    farmName?: string | null;
    harvestDate: string;
    actualQuantity: string;
    unit: string;
}

export interface FarmerAnalyticsData {
    from?: string;
    to?: string;
    groupBy?: AnalyticsGroupBy;
    placedOrderCount: number | null;
    deliveredOrderCount: number | null;
    totalSales: Money | null;
    grossProductRevenue: Money | null;
    platformCommission: Money | null;
    netFarmerRevenue: Money | null;
    deliveryFeesCollected: Money | null;
    averageRating: number | null;
    totalRatings: number | null;
    revenueSeries: TimeSeriesPoint[];
    cropPerformance: CropPerformanceRow[];
    yieldHistory: YieldHistoryRow[];
}

export interface CustomerFavoriteFarm {
    farmId: string;
    farmName: string;
    location?: string | null;
    deliveredOrderCount: number;
    totalSpent: Money;
}

export interface CustomerFavoriteCategory {
    category: string;
    deliveredOrderCount: number;
    totalSpent: Money;
}

export interface CustomerAnalyticsData {
    from?: string;
    to?: string;
    groupBy?: AnalyticsGroupBy;
    placedOrderCount: number | null;
    deliveredOrderCount: number | null;
    totalSpending: Money | null;
    productSpending: Money | null;
    deliverySpending: Money | null;
    spendingSeries: TimeSeriesPoint[];
    favoriteFarms: CustomerFavoriteFarm[];
    favoriteCategories: CustomerFavoriteCategory[];
}

export interface AdminPopularCropRow {
    cropName: string;
    unit: string;
    orderedQuantityProxy: string;
    orderCount: number;
    revenue: Money;
}

export interface AdminRegionalDemandRow {
    region: string;
    orderCount: number;
    revenue: Money;
    orderedQuantitySummary?: string | null;
}

export interface AdminSupplyTrendRow {
    cropName: string;
    unit: string;
    approvedAvailableQuantity: string;
    listingCount: number;
}

export interface AdminAnalyticsData {
    from?: string;
    to?: string;
    groupBy?: AnalyticsGroupBy;
    region?: string | null;
    totalFarmers: number | null;
    totalCustomers: number | null;
    activeFarms: number | null;
    activeListings: number | null;
    placedOrderCount: number | null;
    deliveredOrderCount: number | null;
    grossMerchandiseValue: Money | null;
    platformCommissionRevenue: Money | null;
    deliveryFeesTotal: Money | null;
    revenueSeries: TimeSeriesPoint[];
    popularCrops: AdminPopularCropRow[];
    regionalDemand: AdminRegionalDemandRow[];
    supplyTrends: AdminSupplyTrendRow[];
}

export type SustainabilityEvidenceQuality = 'MEASURED' | 'PROXY' | 'UNAVAILABLE';

export interface SustainabilityIndicatorItem {
    id?: string;
    indicator: string;
    definition: string;
    value: string | number | null;
    unit?: string | null;
    quality: SustainabilityEvidenceQuality;
    coverage: string;
    note?: string | null;
}

export interface SustainabilityAnalyticsData {
    from?: string;
    to?: string;
    indicators: SustainabilityIndicatorItem[];
}
