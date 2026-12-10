import { bffRequest } from '@/lib/api/bff-client';
import type {
    ApiListingType,
    ApiResponse,
    Money,
    OrderAction,
    OrderStatus,
    Paginated,
    PaymentStatus,
} from '@/lib/api/contracts';
import type { OrderDetailRecord, OrderLineItem, OrderListRecord } from './types';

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

/**
 * Thrown when a server payload cannot satisfy its declared contract.
 * Callers must surface this rather than silently manufacturing defaults.
 */
export class ContractViolationError extends Error {
    readonly field: string;

    constructor(message: string, field: string) {
        super(message);
        this.name = 'ContractViolationError';
        this.field = field;
    }
}

function requireString(
    raw: Record<string, unknown>,
    field: string,
    fallback?: string,
): string {
    const value = raw[field];
    if (typeof value === 'string' && value.length > 0) return value;
    if (fallback !== undefined) return fallback;
    throw new ContractViolationError(
        `Server response is missing required field '${field}'.`,
        field,
    );
}

function optionalString(raw: Record<string, unknown>, field: string): string | null {
    const value = raw[field];
    return typeof value === 'string' ? value : null;
}

function toMoney(val: unknown, field: string): Money {
    if (val && typeof val === 'object' && 'amountMinor' in val) {
        const amountMinor = Number((val as { amountMinor: unknown }).amountMinor);
        if (!Number.isFinite(amountMinor)) {
            throw new ContractViolationError(
                `Server response field '${field}.amountMinor' is not a finite number.`,
                field,
            );
        }
        return { amountMinor: Math.round(amountMinor), currency: 'BDT' };
    }
    if (typeof val === 'number' && Number.isFinite(val)) {
        return { amountMinor: Math.round(val * 100), currency: 'BDT' };
    }
    if (typeof val === 'string' && val.trim() !== '' && Number.isFinite(Number(val))) {
        return { amountMinor: Math.round(Number(val) * 100), currency: 'BDT' };
    }
    throw new ContractViolationError(
        `Server response is missing required monetary field '${field}'.`,
        field,
    );
}

/**
 * Explicit, validated translation boundary between the backend `ListingType`
 * enum (IN_STOCK | PRE_ORDER) and the frontend presentation alias
 * (HARVESTED | PREORDER). Presentation aliases are never sent to the backend.
 */
export function mapListingType(rawType: unknown): ApiListingType {
    const s = String(rawType ?? '').toUpperCase();
    if (s === 'PRE_ORDER' || s === 'PREORDER') return 'PREORDER';
    if (s === 'IN_STOCK') return 'HARVESTED';
    throw new ContractViolationError(
        `Unknown listing type '${String(rawType)}' received from the server.`,
        'listingType',
    );
}

/** Reverse mapping used when the frontend must send a backend enum value. */
export function toBackendListingType(presentation: ApiListingType): 'IN_STOCK' | 'PRE_ORDER' {
    return presentation === 'PREORDER' ? 'PRE_ORDER' : 'IN_STOCK';
}

function normalizePaymentStatus(raw: unknown): PaymentStatus {
    const s = String(raw ?? 'PENDING').toUpperCase();
    if (
        s === 'PENDING' ||
        s === 'PAID' ||
        s === 'FAILED' ||
        s === 'REFUNDED' ||
        s === 'PARTIALLY_REFUNDED'
    ) {
        return s;
    }
    throw new ContractViolationError(
        `Unknown payment status '${String(raw)}' received from the server.`,
        'paymentStatus',
    );
}

function normalizeDeliveryStatus(raw: unknown): OrderListRecord['deliveryStatus'] {
    const s = String(raw ?? 'PENDING').toUpperCase();
    if (
        s === 'PENDING' ||
        s === 'ASSIGNED' ||
        s === 'DISPATCHED' ||
        s === 'OUT_FOR_DELIVERY' ||
        s === 'DELIVERED' ||
        s === 'FAILED' ||
        s === 'CANCELLED'
    ) {
        return s;
    }
    throw new ContractViolationError(
        `Unknown delivery status '${String(raw)}' received from the server.`,
        'deliveryStatus',
    );
}

function normalizeOrderStatus(raw: unknown): OrderStatus {
    const s = String(raw ?? '').toUpperCase();
    if (
        s === 'PLACED' ||
        s === 'CONFIRMED' ||
        s === 'PROCESSING' ||
        s === 'HARVESTED' ||
        s === 'OUT_FOR_DELIVERY' ||
        s === 'DELIVERED' ||
        s === 'CANCELLED' ||
        s === 'REFUNDED'
    ) {
        return s;
    }
    throw new ContractViolationError(
        `Unknown order status '${String(raw)}' received from the server.`,
        'status',
    );
}

function normalizeAllowedActions(raw: unknown): OrderAction[] {
    if (!Array.isArray(raw)) return [];
    const known: OrderAction[] = [
        'ACCEPT',
        'REJECT',
        'MARK_PROCESSING',
        'MARK_HARVESTED',
        'DISPATCH',
        'MARK_DELIVERED',
        'REQUEST_CANCELLATION',
    ];
    return raw.filter((a): a is OrderAction =>
        known.includes(String(a) as OrderAction),
    );
}

function normalizeOrderListRecord(rawInput: unknown): OrderListRecord {
    if (!rawInput || typeof rawInput !== 'object') {
        throw new ContractViolationError(
            'Server response for an order list entry is not an object.',
            'order',
        );
    }
    const raw = rawInput as Record<string, unknown>;
    const items = Array.isArray(raw.items) ? (raw.items as Array<Record<string, unknown>>) : [];
    const customer = raw.customer as Record<string, unknown> | undefined;

    return {
        id: requireString(raw, 'id'),
        checkoutId: optionalString(raw, 'checkoutId') ?? undefined,
        farmerId: optionalString(raw, 'farmerId') ?? '',
        farmerName:
            optionalString(raw, 'farmerName') ??
            (typeof customer?.name === 'string' ? customer.name : undefined),
        customerId: requireString(raw, 'customerId'),
        customerName:
            optionalString(raw, 'customerName') ??
            (typeof customer?.name === 'string' ? customer.name : undefined),
        status: normalizeOrderStatus(raw.status),
        paymentStatus: normalizePaymentStatus(raw.paymentStatus),
        deliveryStatus: normalizeDeliveryStatus(raw.deliveryStatus),
        total: toMoney(raw.total ?? raw.totalAmount, 'total'),
        itemCount:
            typeof raw.itemCount === 'number'
                ? raw.itemCount
                : Array.isArray(raw.items)
                  ? raw.items.length
                  : undefined,
        listingTypes: Array.isArray(raw.listingTypes)
            ? (raw.listingTypes as string[]).map((t) => mapListingType(t))
            : [...new Set(items.map((i) => mapListingType(i.listingType)))],
        shortageFlagged: Boolean(raw.shortageFlagged),
        createdAt: requireString(raw, 'createdAt'),
        allowedActions: normalizeAllowedActions(raw.allowedActions),
    };
}

function normalizeOrderDetail(rawInput: unknown): OrderDetailRecord {
    if (!rawInput || typeof rawInput !== 'object') {
        throw new ContractViolationError(
            'Server response for an order detail is not an object.',
            'order',
        );
    }
    const raw = rawInput as Record<string, unknown>;
    const base = normalizeOrderListRecord(raw);
    const items = Array.isArray(raw.items)
        ? (raw.items as Array<Record<string, unknown>>)
        : [];
    const addr = (raw.addressSnapshot ?? raw.shippingAddress ?? {}) as Record<string, unknown>;
    const history = Array.isArray(raw.history)
        ? (raw.history as Array<Record<string, unknown>>)
        : [];

    return {
        ...base,
        productSubtotal: toMoney(raw.productSubtotal ?? raw.subtotal, 'productSubtotal'),
        deliveryFee: toMoney(raw.deliveryFee, 'deliveryFee'),
        addressSnapshot: {
            id: String(addr.id ?? ''),
            recipient: String(addr.recipient ?? addr.recipientName ?? ''),
            phone: String(addr.phone ?? ''),
            line1: String(addr.line1 ?? addr.addressLine ?? ''),
            line2: typeof addr.line2 === 'string' ? addr.line2 : null,
            city: String(addr.city ?? addr.division ?? addr.district ?? ''),
            district: String(addr.district ?? addr.division ?? ''),
            postalCode: String(addr.postalCode ?? ''),
        },
        items: items.map((item) => {
            return {
                id: String(item.id ?? ''),
                listingId: String(item.listingId ?? ''),
                cropName: String(item.cropName ?? item.productName ?? 'Produce'),
                variety: (item.variety as string | null) ?? null,
                listingType: mapListingType(item.listingType),
                quantity: String(item.quantity ?? '1'),
                unit: String(item.unit ?? 'unit'),
                unitPrice: toMoney(item.unitPrice, 'items.unitPrice'),
                lineTotal: toMoney(item.lineTotal, 'items.lineTotal'),
                expectedHarvestDate: (item.expectedHarvestDate as string | null) ?? null,
                harvestConfirmed: Boolean(item.harvestConfirmed),
                canReview:
                    typeof item.canReview === 'boolean'
                        ? item.canReview
                        : base.status === 'DELIVERED',
                canReviewBuyer:
                    typeof item.canReviewBuyer === 'boolean'
                        ? item.canReviewBuyer
                        : false,
                review: (item.review as OrderLineItem['review']) ?? null,
                reviews: Array.isArray(item.reviews)
                    ? (item.reviews as OrderLineItem['reviews'])
                    : [],
            };
        }),
        history: history.map((h) => {
            const newData = (h.newData ?? {}) as Record<string, unknown>;
            const oldData = (h.oldData ?? {}) as Record<string, unknown>;
            // Audit event actions (e.g. ORDER_ACCEPTED) are NOT order statuses.
            // Prefer the recorded status payload when present.
            const statusValue =
                typeof newData.status === 'string'
                    ? newData.status
                    : typeof oldData.status === 'string'
                      ? oldData.status
                      : typeof h.status === 'string'
                        ? h.status
                        : String(h.action ?? '');
            return {
                id: String(h.id ?? ''),
                status: statusValue,
                reason:
                    (typeof newData.reason === 'string' ? newData.reason : null) ??
                    (h.reason as string | null) ??
                    null,
                actorRole: (h.actorRole as string | undefined) ?? undefined,
                occurredAt: String(h.occurredAt ?? h.createdAt ?? ''),
            };
        }),
        cancellationRequest:
            (raw.cancellationRequest as OrderDetailRecord['cancellationRequest']) ?? null,
        canRateFarmer: Boolean(raw.canRateFarmer),
        farmerRating: (raw.farmerRating as OrderDetailRecord['farmerRating']) ?? null,
        dispute: (raw.dispute as OrderDetailRecord['dispute']) ?? null,
        deliveryConfirmedAt:
            (raw.deliveryConfirmedAt as string | null | undefined) ?? null,
        deliveryConfirmedById:
            (raw.deliveryConfirmedById as string | null | undefined) ?? null,
        canConfirmDelivery: Boolean(raw.canConfirmDelivery),
    };
}

// ─── Response contracts (one per backend operation) ───────────────────────────

/** POST /orders/:id/accept — returns the authoritative order DTO. */
export type AcceptOrderResult = OrderDetailRecord;

/** POST /orders/:id/reject — returns the authoritative order DTO. */
export type RejectOrderResult = OrderDetailRecord;

/** POST /orders/:id/status — returns the authoritative order DTO. */
export type UpdateOrderStatusResult = OrderDetailRecord;

/**
 * POST /orders/:id/cancellation-requests — a COMPACT cancellation-request
 * result. It is NOT an order DTO and must never be normalized as one.
 */
export interface CancellationRequestResult {
    requestId: string;
    orderId: string;
    status: 'PENDING';
    reason: string;
    createdAt: string;
}

/** POST /orders/:id/cancellation-requests/:requestId/resolve */
export interface CancellationResolutionResult {
    requestId: string;
    orderId: string;
    decision: 'APPROVED' | 'REJECTED';
    orderStatus: OrderStatus;
}

/** GET /orders/:id/delivery */
export interface OrderDeliveryResult {
    orderId: string;
    orderNumber: string;
    orderStatus: OrderStatus;
    delivery: {
        id: string;
        orderId: string;
        status: string;
        trackingNumber: string | null;
        dispatchedAt: string | null;
        deliveredAt: string | null;
        deliveryNote: string | null;
        createdAt: string;
        updatedAt: string;
    };
}

/** GET /orders/:id/payment */
export interface OrderPaymentResult {
    orderId: string;
    orderNumber: string;
    orderStatus: OrderStatus;
    farmerId: string | null;
    farmerName: string | null;
    payment: {
        id: string;
        provider: string;
        providerPaymentId: string | null;
        status: PaymentStatus;
        paymentMethod: string | null;
        paidAt: string | null;
    } | null;
    breakdown: {
        subtotalMinor: number;
        subtotal: string;
        deliveryFeeMinor: number;
        deliveryFee: string;
        rateBps: number;
        ratePercent: number;
        commissionMinor: number;
        commission: string;
        farmerNetMinor: number;
        farmerNet: string;
        customerTotalMinor: number;
        customerTotal: string;
        currency: string;
    };
}

/** GET /payments/:id */
export interface PaymentResult {
    id: string;
    orderId: string;
    orderNumber: string;
    orderStatus: OrderStatus;
    provider: string;
    providerPaymentId: string | null;
    amount: string;
    currency: string;
    status: PaymentStatus;
    paymentMethod: string | null;
    paidAt: string | null;
    createdAt: string;
    updatedAt: string;
    breakdown: OrderPaymentResult['breakdown'];
}

function normalizeCancellationRequestResult(raw: unknown): CancellationRequestResult {
    if (!raw || typeof raw !== 'object') {
        throw new ContractViolationError(
            'Cancellation request response is not an object.',
            'cancellationRequest',
        );
    }
    const r = raw as Record<string, unknown>;
    const status = String(r.status ?? '').toUpperCase();
    if (status !== 'PENDING') {
        throw new ContractViolationError(
            `Unexpected cancellation request status '${String(r.status)}'.`,
            'cancellationRequest.status',
        );
    }
    return {
        requestId: requireString(r, 'requestId'),
        orderId: requireString(r, 'orderId'),
        status: 'PENDING',
        reason: String(r.reason ?? ''),
        createdAt: requireString(r, 'createdAt'),
    };
}

function normalizeCancellationResolutionResult(
    raw: unknown,
): CancellationResolutionResult {
    if (!raw || typeof raw !== 'object') {
        throw new ContractViolationError(
            'Cancellation resolution response is not an object.',
            'cancellationResolution',
        );
    }
    const r = raw as Record<string, unknown>;
    const decision = String(r.decision ?? '').toUpperCase();
    if (decision !== 'APPROVED' && decision !== 'REJECTED') {
        throw new ContractViolationError(
            `Unexpected cancellation decision '${String(r.decision)}'.`,
            'cancellationResolution.decision',
        );
    }
    return {
        requestId: requireString(r, 'requestId'),
        orderId: requireString(r, 'orderId'),
        decision,
        orderStatus: normalizeOrderStatus(r.orderStatus),
    };
}

// ─── API operations ───────────────────────────────────────────────────────────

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
        const list = Array.isArray(raw.data)
            ? raw.data.map(normalizeOrderListRecord)
            : [];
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

export async function acceptOrder(orderId: string): Promise<AcceptOrderResult> {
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
): Promise<RejectOrderResult> {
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
): Promise<UpdateOrderStatusResult> {
    const raw = await bffRequest<
        ApiResponse<OrderDetailRecord> | OrderDetailRecord
    >(`/orders/${encodeURIComponent(orderId)}/status`, {
        method: 'POST',
        body: JSON.stringify({ targetStatus, ...(reason ? { reason } : {}) }),
    });
    return normalizeOrderDetail(unwrap(raw));
}

/**
 * Requests customer cancellation. The backend returns a compact
 * cancellation-request result, NOT an order DTO.
 */
export async function requestOrderCancellation(
    orderId: string,
    reason: string,
): Promise<CancellationRequestResult> {
    const raw = await bffRequest<
        ApiResponse<CancellationRequestResult> | CancellationRequestResult
    >(`/orders/${encodeURIComponent(orderId)}/cancellation-requests`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
    });
    return normalizeCancellationRequestResult(unwrap(raw));
}

export async function resolveOrderCancellation(
    orderId: string,
    requestId: string,
    approve: boolean,
    reason: string,
): Promise<CancellationResolutionResult> {
    const raw = await bffRequest<
        ApiResponse<CancellationResolutionResult> | CancellationResolutionResult
    >(
        `/orders/${encodeURIComponent(orderId)}/cancellation-requests/${encodeURIComponent(requestId)}/resolve`,
        {
            method: 'POST',
            body: JSON.stringify({
                approve,
                reason,
            }),
        },
    );
    return normalizeCancellationResolutionResult(unwrap(raw));
}

export async function getOrderDelivery(
    orderId: string,
    signal?: AbortSignal,
): Promise<OrderDeliveryResult> {
    const raw = await bffRequest<
        ApiResponse<OrderDeliveryResult> | OrderDeliveryResult
    >(`/orders/${encodeURIComponent(orderId)}/delivery`, { method: 'GET', signal });
    return unwrap(raw);
}

export async function getOrderPaymentBreakdown(
    orderId: string,
    signal?: AbortSignal,
): Promise<OrderPaymentResult> {
    const raw = await bffRequest<
        ApiResponse<OrderPaymentResult> | OrderPaymentResult
    >(`/orders/${encodeURIComponent(orderId)}/payment`, { method: 'GET', signal });
    return unwrap(raw);
}

export async function getPaymentById(
    paymentId: string,
    signal?: AbortSignal,
): Promise<PaymentResult> {
    const raw = await bffRequest<ApiResponse<PaymentResult> | PaymentResult>(
        `/payments/${encodeURIComponent(paymentId)}`,
        { method: 'GET', signal },
    );
    return unwrap(raw);
}
