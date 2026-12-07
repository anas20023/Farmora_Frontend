import { bffRequest } from '@/lib/api/bff-client';
import type { ApiResponse, OrderStatus, Paginated } from '@/lib/api/contracts';
import type { OrderDetailRecord, OrderListRecord } from './types';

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

export async function getOrders(
    params?: {
        status?: string;
        type?: string;
        page?: number;
        limit?: number;
    },
    signal?: AbortSignal,
): Promise<Paginated<OrderListRecord>> {
    const qs = new URLSearchParams();
    if (params?.status && params.status !== 'ALL') {
        qs.set('status', params.status);
    }
    if (params?.type && params.type !== 'ALL') {
        qs.set('type', params.type);
    }
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const query = qs.toString();

    const raw = await bffRequest<
        Paginated<OrderListRecord> | ApiResponse<OrderListRecord[]> | OrderListRecord[]
    >(`/orders${query ? `?${query}` : ''}`, {
        method: 'GET',
        signal,
    });

    if (Array.isArray(raw)) {
        return {
            data: raw,
            meta: {
                page: params?.page ?? 1,
                limit: params?.limit ?? 20,
                total: raw.length,
            },
        };
    }

    if (raw && typeof raw === 'object' && 'data' in raw) {
        const list = Array.isArray(raw.data) ? raw.data : [];
        const meta =
            'meta' in raw && raw.meta
                ? raw.meta
                : {
                      page: params?.page ?? 1,
                      limit: params?.limit ?? 20,
                      total: list.length,
                  };
        return { data: list, meta };
    }

    return { data: [], meta: { page: 1, limit: 20, total: 0 } };
}

export async function getOrderDetail(
    orderId: string,
    signal?: AbortSignal,
): Promise<OrderDetailRecord> {
    const raw = await bffRequest<
        ApiResponse<OrderDetailRecord> | OrderDetailRecord
    >(`/orders/${encodeURIComponent(orderId)}`, {
        method: 'GET',
        signal,
    });
    return unwrap(raw);
}

export async function acceptOrder(
    orderId: string,
): Promise<OrderDetailRecord> {
    const raw = await bffRequest<
        ApiResponse<OrderDetailRecord> | OrderDetailRecord
    >(`/orders/${encodeURIComponent(orderId)}/accept`, {
        method: 'POST',
    });
    return unwrap(raw);
}

export async function rejectOrder(
    orderId: string,
    reason: string,
): Promise<OrderDetailRecord> {
    const raw = await bffRequest<
        ApiResponse<OrderDetailRecord> | OrderDetailRecord
    >(`/orders/${encodeURIComponent(orderId)}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
    });
    return unwrap(raw);
}

export async function updateOrderStatus(
    orderId: string,
    targetStatus: OrderStatus,
    reason?: string,
): Promise<OrderDetailRecord> {
    const raw = await bffRequest<
        ApiResponse<OrderDetailRecord> | OrderDetailRecord
    >(`/orders/${encodeURIComponent(orderId)}/status`, {
        method: 'POST',
        body: JSON.stringify({ targetStatus, ...(reason ? { reason } : {}) }),
    });
    return unwrap(raw);
}

export async function requestOrderCancellation(
    orderId: string,
    reason: string,
): Promise<OrderDetailRecord> {
    const raw = await bffRequest<
        ApiResponse<OrderDetailRecord> | OrderDetailRecord
    >(`/orders/${encodeURIComponent(orderId)}/cancellation-requests`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
    });
    return unwrap(raw);
}

export async function resolveOrderCancellation(
    orderId: string,
    requestId: string,
    approve: boolean,
    reason: string,
): Promise<OrderDetailRecord> {
    const raw = await bffRequest<
        ApiResponse<OrderDetailRecord> | OrderDetailRecord
    >(
        `/orders/${encodeURIComponent(orderId)}/cancellation-requests/${encodeURIComponent(requestId)}/resolve`,
        {
            method: 'POST',
            body: JSON.stringify({ approve, reason }),
        },
    );
    return unwrap(raw);
}
