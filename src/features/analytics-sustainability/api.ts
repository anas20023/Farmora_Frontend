import { bffRequest } from '@/lib/api/bff-client';
import type { ApiResponse } from '@/lib/api/contracts';
import type {
    AdminAnalyticsData,
    AnalyticsQueryParams,
    CustomerAnalyticsData,
    FarmerAnalyticsData,
    SustainabilityAnalyticsData,
    SustainabilityIndicatorItem,
} from './types';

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

function buildQueryString(params?: AnalyticsQueryParams): string {
    const qs = new URLSearchParams();
    if (params?.from) qs.set('from', params.from);
    if (params?.to) qs.set('to', params.to);
    if (params?.groupBy) qs.set('groupBy', params.groupBy);
    if (params?.region?.trim()) qs.set('region', params.region.trim());
    const str = qs.toString();
    return str ? `?${str}` : '';
}

export async function getFarmerAnalytics(
    params?: AnalyticsQueryParams,
    signal?: AbortSignal,
): Promise<FarmerAnalyticsData> {
    const raw = await bffRequest<
        ApiResponse<FarmerAnalyticsData> | FarmerAnalyticsData
    >(`/analytics/farmer${buildQueryString(params)}`, {
        method: 'GET',
        signal,
    });
    return unwrap(raw);
}

export async function getCustomerAnalytics(
    params?: AnalyticsQueryParams,
    signal?: AbortSignal,
): Promise<CustomerAnalyticsData> {
    const raw = await bffRequest<
        ApiResponse<CustomerAnalyticsData> | CustomerAnalyticsData
    >(`/analytics/customer${buildQueryString(params)}`, {
        method: 'GET',
        signal,
    });
    return unwrap(raw);
}

export async function getAdminAnalytics(
    params?: AnalyticsQueryParams,
    signal?: AbortSignal,
): Promise<AdminAnalyticsData> {
    const raw = await bffRequest<
        ApiResponse<AdminAnalyticsData> | AdminAnalyticsData
    >(`/analytics/admin${buildQueryString(params)}`, {
        method: 'GET',
        signal,
    });
    return unwrap(raw);
}

export async function getSustainabilityAnalytics(
    params?: Pick<AnalyticsQueryParams, 'from' | 'to'>,
    signal?: AbortSignal,
): Promise<SustainabilityAnalyticsData> {
    const raw = await bffRequest<
        | ApiResponse<SustainabilityAnalyticsData | SustainabilityIndicatorItem[]>
        | SustainabilityAnalyticsData
        | SustainabilityIndicatorItem[]
    >(`/analytics/sustainability${buildQueryString(params)}`, {
        method: 'GET',
        signal,
    });

    const data = unwrap(raw);
    if (Array.isArray(data)) {
        return { from: params?.from, to: params?.to, indicators: data };
    }
    return {
        from: data?.from ?? params?.from,
        to: data?.to ?? params?.to,
        indicators: Array.isArray(data?.indicators) ? data.indicators : [],
    };
}
