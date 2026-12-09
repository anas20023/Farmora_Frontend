export interface AnalyticsQueryParams {
    from?: string;
    to?: string;
    groupBy?: 'day' | 'month';
}

export type AnalyticsReport = Record<string, any>;
