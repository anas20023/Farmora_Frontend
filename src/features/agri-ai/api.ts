import { bffRequest } from '@/lib/api/bff-client';
import type { ApiResponse, Paginated } from '@/lib/api/contracts';
import type {
    AiConversation,
    AiMessage,
    CustomerRecommendationItem,
    FarmerRecommendationItem,
} from './types';
import type { FarmerAdvisory } from './types/advisory';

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

export async function listAiConversations(
    params?: { page?: number; limit?: number },
    signal?: AbortSignal,
): Promise<Paginated<AiConversation>> {
    const qs = new URLSearchParams();
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const query = qs.toString();
    const res = await bffRequest<
        Paginated<AiConversation> | ApiResponse<AiConversation[]>
    >(`/ai/conversations${query ? `?${query}` : ''}`, {
        method: 'GET',
        signal,
    });
    const list = Array.isArray((res as Paginated<AiConversation>).data)
        ? (res as Paginated<AiConversation>).data
        : [];
    const meta = (res as Paginated<AiConversation>).meta ?? {
        page: params?.page ?? 1,
        limit: params?.limit ?? 20,
        total: list.length,
    };
    return { data: list, meta };
}

export async function createAiConversation(
    payload?: { title?: string },
    signal?: AbortSignal,
): Promise<AiConversation> {
    const res = await bffRequest<ApiResponse<AiConversation> | AiConversation>(
        '/ai/conversations',
        {
            method: 'POST',
            body: JSON.stringify(payload ?? {}),
            signal,
        },
    );
    return unwrap(res);
}

export async function getAiConversation(
    id: string,
    params?: { page?: number; limit?: number },
    signal?: AbortSignal,
): Promise<AiConversation> {
    const qs = new URLSearchParams();
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const query = qs.toString();
    const res = await bffRequest<ApiResponse<AiConversation> | AiConversation>(
        `/ai/conversations/${encodeURIComponent(id)}${query ? `?${query}` : ''}`,
        { method: 'GET', signal },
    );
    return unwrap(res);
}

export async function sendAiMessage(
    conversationId: string,
    message: string,
    context?: {
        latitude?: number;
        longitude?: number;
        location?: string;
    },
    signal?: AbortSignal,
): Promise<{
    userMessage?: AiMessage;
    assistantMessage?: AiMessage;
    message?: AiMessage;
    answer?: string;
    status?: string;
    citations?: AiMessage['citations'];
    disclaimer?: string;
}> {
    const res = await bffRequest<ApiResponse<any> | any>(
        `/ai/conversations/${encodeURIComponent(conversationId)}/messages`,
        {
            method: 'POST',
            body: JSON.stringify({ message, ...context }),
            signal,
        },
    );
    return unwrap(res);
}

export async function deleteAiConversation(
    id: string,
    signal?: AbortSignal,
): Promise<void> {
    await bffRequest(`/ai/conversations/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        signal,
    });
}

export async function getCustomerRecommendations(
    params?: { limit?: number; explain?: boolean },
    signal?: AbortSignal,
): Promise<{ items: CustomerRecommendationItem[]; raw?: unknown }> {
    const qs = new URLSearchParams();
    if (params?.limit) qs.set('limit', String(params.limit));
    if (params?.explain !== undefined) qs.set('explain', String(params.explain));
    const query = qs.toString();
    const res = await bffRequest<ApiResponse<any> | any>(
        `/recommendations/customer${query ? `?${query}` : ''}`,
        { method: 'GET', signal },
    );
    const data = unwrap(res);
    const items = Array.isArray(data)
        ? data
        : Array.isArray(data?.recommendations)
          ? data.recommendations
          : Array.isArray(data?.items)
            ? data.items
            : [];
    return { items, raw: data };
}

export async function getFarmerRecommendations(
    params?: { limit?: number; explain?: boolean },
    signal?: AbortSignal,
): Promise<{ items: FarmerRecommendationItem[]; raw?: unknown }> {
    const qs = new URLSearchParams();
    if (params?.limit) qs.set('limit', String(params.limit));
    if (params?.explain !== undefined) qs.set('explain', String(params.explain));
    const query = qs.toString();
    const res = await bffRequest<ApiResponse<any> | any>(
        `/recommendations/farmer${query ? `?${query}` : ''}`,
        { method: 'GET', signal },
    );
    const data = unwrap(res);
    const items = Array.isArray(data)
        ? data
        : Array.isArray(data?.recommendations)
          ? data.recommendations
          : Array.isArray(data?.items)
            ? data.items
            : [];
    return { items, raw: data };
}

/**
 * Fetches the weather-grounded farmer advisory.
 *
 * `coordinates` is the browser-reported location. When omitted the backend
 * falls back to the farm's saved coordinates.
 */
export async function getFarmerAdvisory(
    params?: {
        farmId?: string;
        coordinates?: { latitude: number; longitude: number };
        days?: number;
    },
    signal?: AbortSignal,
): Promise<FarmerAdvisory> {
    const qs = new URLSearchParams();
    if (params?.farmId) qs.set('farmId', params.farmId);
    if (params?.coordinates) {
        qs.set('latitude', String(params.coordinates.latitude));
        qs.set('longitude', String(params.coordinates.longitude));
    }
    if (params?.days) qs.set('days', String(params.days));
    const query = qs.toString();

    const res = await bffRequest<ApiResponse<FarmerAdvisory> | FarmerAdvisory>(
        `/ai/advisory${query ? `?${query}` : ''}`,
        { method: 'GET', signal },
    );
    return unwrap(res);
}
