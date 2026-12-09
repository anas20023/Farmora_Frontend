import { bffRequest } from '@/lib/api/bff-client';
import type { ApiResponse } from '@/lib/api/contracts';
import type { UpdateUserPreferencesPayload, UserPreferences } from './types';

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

export async function getMyPreferences(
    signal?: AbortSignal,
): Promise<UserPreferences> {
    const res = await bffRequest<ApiResponse<UserPreferences> | UserPreferences>(
        '/preferences/me',
        { method: 'GET', signal },
    );
    const data = unwrap(res);
    return {
        preferredCategories: Array.isArray(data?.preferredCategories)
            ? data.preferredCategories
            : [],
        preferredDivisions: Array.isArray(data?.preferredDivisions)
            ? data.preferredDivisions
            : [],
        maxPriceMinor: data?.maxPriceMinor ?? null,
        searchHistoryOptIn: Boolean(data?.searchHistoryOptIn ?? true),
    };
}

export async function updateMyPreferences(
    payload: UpdateUserPreferencesPayload,
    signal?: AbortSignal,
): Promise<UserPreferences> {
    const res = await bffRequest<ApiResponse<UserPreferences> | UserPreferences>(
        '/preferences/me',
        {
            method: 'PATCH',
            body: JSON.stringify(payload),
            signal,
        },
    );
    return unwrap(res);
}
