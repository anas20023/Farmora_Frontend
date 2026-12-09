import { bffRequest } from '@/lib/api/bff-client';
import type { ApiListingType, ApiResponse, Money, OrderStatus, Paginated } from '@/lib/api/contracts';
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

function toMoney(val: unknown): Money {
    if (val && typeof val === 'object' && 'amountMinor' in val) {
        return {
            amountMinor: Number((val as { amountMinor: unknown }).amountMinor) || 0,
            currency: 'BDT',
        };
    }
    const num = Number(val ?? 0);
    return {
        amountMinor: Number.isFinite(num) ? Math.round(num * 100) : 0,
        currency: 'BDT',
    };
}

function mapListingType(rawType: unknown): ApiListingType {
    const s = String(rawType ?? '').toUpperCase();
    return s === 'PRE_ORDER' || s === 'PREORDER' ? 'PREORDER' : 'HARVESTED';
}

function normalizeOrderListRecord(rawInput: unknown): OrderListRecord {
    const raw = (rawInput && typeof rawInput === 'object' ? rawInput : {}) as Record<string, any>;
    const items: any[] = Array.isArray(raw.items) ? raw.items : [];
    return {
        id: String(raw.id ?? ''),
        checkoutId: raw.checkoutId,
        farmerId: String(raw.farmerId ?? ''),
        farmerName: raw.farmerName ?? raw.farmer?.name,
        customerId: String(raw.customerId ?? ''),
        customerName: raw.customerName ?? raw.customer?.name,
        status: (raw.status ?? 'PLACED') as OrderStatus,
        paymentStatus: (raw.paymentStatus === 'PAID' ? 'SUCCESSFUL' : raw.paymentStatus ?? 'PENDING') as OrderListRecord['paymentStatus'],
        deliveryStatus: (raw.deliveryStatus ?? 'PENDING') as OrderListRecord['deliveryStatus'],
        total: toMoney(raw.total ?? raw.totalAmount),
        itemCount: raw.itemCount ?? items.length,
        listingTypes: raw.listingTypes ?? [...new Set(items.map((i) => mapListingType(i.listingType)))],
        shortageFlagged: Boolean(raw.shortageFlagged),
        createdAt: String(raw.createdAt ?? raw.placedAt ?? new Date().toISOString()),
        allowedActions: Array.isArray(raw.allowedActions) ? raw.allowedActions : [],
    };
}

function normalizeOrderDetail(rawInput: unknown): OrderDetailRecord {
    const raw = (rawInput && typeof rawInput === 'object' ? rawInput : {}) as Record<string, any>;
    const base = normalizeOrderListRecord(raw);
    const items: any[] = Array.isArray(raw.items) ? raw.items : [];
    const addr = (raw.addressSnapshot ?? raw.shippingAddress ?? {}) as Record<string, any>;
    const history: any[] = Array.isArray(raw.history) ? raw.history : [];

    return {
        ...base,
        productSubtotal: toMoney(raw.productSubtotal ?? raw.subtotal),
        deliveryFee: toMoney(raw.deliveryFee),
        addressSnapshot: {
            id: String(addr.id ?? ''),
            recipient: String(addr.recipient ?? addr.recipientName ?? ''),
            phone: String(addr.phone ?? ''),
            line1: String(addr.line1 ?? addr.addressLine ?? ''),
            line2: addr.line2 ?? null,
            city: String(addr.city ?? addr.division ?? addr.district ?? ''),
            district: String(addr.district ?? addr.division ?? ''),
            postalCode: String(addr.postalCode ?? ''),
        },
        items: items.map((item) => ({
            id: String(item.id ?? ''),
            listingId: String(item.listingId ?? ''),
            cropName: String(item.cropName ?? item.productName ?? 'Produce'),
            variety: item.variety ?? null,
            listingType: mapListingType(item.listingType),
            quantity: String(item.quantity ?? '1'),
            unit: String(item.unit ?? 'unit'),
            unitPrice: toMoney(item.unitPrice),
            lineTotal: toMoney(item.lineTotal),
            expectedHarvestDate: item.expectedHarvestDate ?? null,
            harvestConfirmed: Boolean(item.harvestConfirmed),
            canReview: item.canReview ?? raw.status === 'DELIVERED',
            review: item.review ?? null,
        })),
        history: history.map((h) => ({
            id: String(h.id ?? ''),
            status: String(h.status ?? h.action ?? ''),
            reason: h.reason ?? h.newData?.reason ?? null,
            actorRole: h.actorRole ?? h.actor?.role,
            occurredAt: String(h.occurredAt ?? h.createdAt ?? ''),
        })),
        cancellationRequest: raw.cancellationRequest ?? null,
        canRateFarmer: Boolean(raw.canRateFarmer),
        farmerRating: raw.farmerRating ?? null,
        dispute: raw.dispute ?? null,
    };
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
            data: raw.map(normalizeOrderListRecord),
            meta: {
                page: params?.page ?? 1,
                limit: params?.limit ?? 20,
                total: raw.length,
            },
        };
    }

    if (raw && typeof raw === 'object' && 'data' in raw) {
        const list = Array.isArray(raw.data) ? raw.data.map(normalizeOrderListRecord) : [];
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
    return normalizeOrderDetail(unwrap(raw));
}

export async function acceptOrder(
    orderId: string,
): Promise<OrderDetailRecord> {
    const raw = await bffRequest<
        ApiResponse<OrderDetailRecord> | OrderDetailRecord
    >(`/orders/${encodeURIComponent(orderId)}/accept`, {
        method: 'POST',
    });
    return normalizeOrderDetail(unwrap(raw));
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
    return normalizeOrderDetail(unwrap(raw));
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
    return normalizeOrderDetail(unwrap(raw));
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
    return normalizeOrderDetail(unwrap(raw));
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
            body: JSON.stringify({
                action: approve ? 'APPROVE' : 'REJECT',
                reason,
            }),
        },
    );
    return normalizeOrderDetail(unwrap(raw));
}

export async function getOrderDelivery(
    orderId: string,
    signal?: AbortSignal,
): Promise<Record<string, any>> {
    const raw = await bffRequest<ApiResponse<Record<string, any>> | Record<string, any>>(
        `/orders/${encodeURIComponent(orderId)}/delivery`,
        { method: 'GET', signal },
    );
    return unwrap(raw);
}

export async function getOrderPaymentBreakdown(
    orderId: string,
    signal?: AbortSignal,
): Promise<Record<string, any>> {
    const raw = await bffRequest<ApiResponse<Record<string, any>> | Record<string, any>>(
        `/orders/${encodeURIComponent(orderId)}/payment`,
        { method: 'GET', signal },
    );
    return unwrap(raw);
}

export async function getPaymentById(
    paymentId: string,
    signal?: AbortSignal,
): Promise<Record<string, any>> {
    const raw = await bffRequest<ApiResponse<Record<string, any>> | Record<string, any>>(
        `/payments/${encodeURIComponent(paymentId)}`,
        { method: 'GET', signal },
    );
    return unwrap(raw);
}
