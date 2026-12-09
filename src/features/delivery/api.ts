import { bffRequest } from '@/lib/api/bff-client';
import type { ApiResponse, DeliveryStatus, Paginated } from '@/lib/api/contracts';
import type { CreateAddressPayload, DeliveryAddress } from '@/features/cart-checkout';
import type {
    AdminDeliveryRecord,
    CreateDeliveryPartnerPayload,
    DeliveryPartnerRecord,
    OrderDeliveryRecord,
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

function normalizePaginated<T>(
    raw: Paginated<T> | ApiResponse<T[]> | T[],
    page = 1,
    limit = 20,
): Paginated<T> {
    if (Array.isArray(raw)) {
        return { data: raw, meta: { page, limit, total: raw.length } };
    }
    if (raw && typeof raw === 'object' && 'data' in raw) {
        const list = Array.isArray(raw.data) ? raw.data : [];
        const meta =
            'meta' in raw && raw.meta
                ? raw.meta
                : { page, limit, total: list.length };
        return { data: list, meta };
    }
    return { data: [], meta: { page, limit, total: 0 } };
}

export async function updateDeliveryAddress(
    addressId: string,
    payload: Partial<CreateAddressPayload>,
): Promise<DeliveryAddress> {
    const raw = await bffRequest<
        ApiResponse<DeliveryAddress> | DeliveryAddress
    >(`/addresses/${encodeURIComponent(addressId)}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
    });
    return unwrap(raw);
}

export async function deleteDeliveryAddress(addressId: string): Promise<void> {
    await bffRequest<unknown>(`/addresses/${encodeURIComponent(addressId)}`, {
        method: 'DELETE',
    });
}

export async function getOrderDelivery(
    orderId: string,
    signal?: AbortSignal,
): Promise<OrderDeliveryRecord> {
    const raw = await bffRequest<
        ApiResponse<OrderDeliveryRecord> | OrderDeliveryRecord
    >(`/orders/${encodeURIComponent(orderId)}/delivery`, {
        method: 'GET',
        signal,
    });
    return unwrap(raw);
}

export async function getAdminDeliveries(
    params?: { status?: string; page?: number; limit?: number },
    signal?: AbortSignal,
): Promise<Paginated<AdminDeliveryRecord>> {
    const page = params?.page ?? 1;
    const limit = params?.limit ?? 20;
    const qs = new URLSearchParams({
        page: String(page),
        limit: String(limit),
    });
    if (params?.status && params.status !== 'ALL') {
        qs.set('status', params.status);
    }

    const raw = await bffRequest<
        | Paginated<AdminDeliveryRecord>
        | ApiResponse<AdminDeliveryRecord[]>
        | AdminDeliveryRecord[]
    >(`/admin/deliveries?${qs.toString()}`, {
        method: 'GET',
        signal,
    });

    return normalizePaginated(raw, page, limit);
}

export async function assignAdminDeliveryPartner(
    deliveryId: string,
    partnerId: string,
): Promise<AdminDeliveryRecord> {
    const raw = await bffRequest<
        ApiResponse<AdminDeliveryRecord> | AdminDeliveryRecord
    >(`/admin/deliveries/${encodeURIComponent(deliveryId)}/assign`, {
        method: 'POST',
        body: JSON.stringify({ partnerId }),
    });
    return unwrap(raw);
}

export async function updateAdminDeliveryStatus(
    deliveryId: string,
    targetStatus: DeliveryStatus,
    reason?: string,
): Promise<AdminDeliveryRecord> {
    const raw = await bffRequest<
        ApiResponse<AdminDeliveryRecord> | AdminDeliveryRecord
    >(`/admin/deliveries/${encodeURIComponent(deliveryId)}/status`, {
        method: 'POST',
        body: JSON.stringify({
            targetStatus,
            ...(reason?.trim() ? { reason: reason.trim() } : {}),
        }),
    });
    return unwrap(raw);
}

export async function getAdminDeliveryPartners(
    signal?: AbortSignal,
): Promise<DeliveryPartnerRecord[]> {
    const raw = await bffRequest<
        ApiResponse<DeliveryPartnerRecord[]> | DeliveryPartnerRecord[]
    >('/admin/delivery-partners', { method: 'GET', signal });
    const data = unwrap(raw);
    return Array.isArray(data) ? data : [];
}

export async function createAdminDeliveryPartner(
    payload: CreateDeliveryPartnerPayload,
): Promise<DeliveryPartnerRecord> {
    const raw = await bffRequest<
        ApiResponse<DeliveryPartnerRecord> | DeliveryPartnerRecord
    >('/admin/delivery-partners', {
        method: 'POST',
        body: JSON.stringify(payload),
    });
    return unwrap(raw);
}
