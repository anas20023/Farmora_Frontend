import { bffRequest } from '@/lib/api/bff-client';
import type { ApiResponse } from '@/lib/api/contracts';
import type {
    AdminAnalyticsReport,
    AnalyticsQueryParams,
    AnalyticsReport,
    BuyerAnalyticsReport,
    FarmerAnalyticsReport,
    SustainabilityAnalyticsReport,
} from './types';

function buildQuery(params?: AnalyticsQueryParams): string {
    const qs = new URLSearchParams();
    if (params?.from) qs.set('from', params.from);
    if (params?.to) qs.set('to', params.to);
    if (params?.groupBy) qs.set('groupBy', params.groupBy);
    const s = qs.toString();
    return s ? `?${s}` : '';
}

function unwrap<T>(payload: ApiResponse<T> | T): T {
    if (
        payload &&
        typeof payload === 'object' &&
        'data' in payload &&
        payload.data !== undefined
    ) {
        return payload.data;
    }
    return payload as T;
}

export async function getFarmerAnalytics(
    params?: AnalyticsQueryParams,
    signal?: AbortSignal,
): Promise<FarmerAnalyticsReport> {
    const res = await bffRequest<
        ApiResponse<FarmerAnalyticsReport> | FarmerAnalyticsReport
    >(`/analytics/farmer${buildQuery(params)}`, { method: 'GET', signal });
    return unwrap(res);
}

export async function getCustomerAnalytics(
    params?: AnalyticsQueryParams,
    signal?: AbortSignal,
): Promise<BuyerAnalyticsReport> {
    const res = await bffRequest<
        ApiResponse<BuyerAnalyticsReport> | BuyerAnalyticsReport
    >(`/analytics/customer${buildQuery(params)}`, { method: 'GET', signal });
    return unwrap(res);
}

export async function getAdminAnalytics(
    params?: AnalyticsQueryParams,
    signal?: AbortSignal,
): Promise<AdminAnalyticsReport> {
    const res = await bffRequest<
        ApiResponse<AdminAnalyticsReport> | AdminAnalyticsReport
    >(`/analytics/admin${buildQuery(params)}`, { method: 'GET', signal });
    return unwrap(res);
}

export async function getSustainabilityAnalytics(
    params?: AnalyticsQueryParams,
    signal?: AbortSignal,
): Promise<SustainabilityAnalyticsReport> {
    const res = await bffRequest<
        ApiResponse<SustainabilityAnalyticsReport> | SustainabilityAnalyticsReport
    >(`/analytics/sustainability${buildQuery(params)}`, { method: 'GET', signal });
    return unwrap(res);
}

export type { AnalyticsReport };
