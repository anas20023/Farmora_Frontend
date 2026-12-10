import { bffRequest } from '@/lib/api/bff-client';
import type { ApiResponse, PaymentStatus } from '@/lib/api/contracts';
import type {
    CartSummary,
    CheckoutQuote,
    CheckoutSession,
    CreateAddressPayload,
    DeliveryAddress,
    PaymentOutcome,
    SimulatedPaymentResult,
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

function toMoney(val: unknown, minorFallback = 0): { amountMinor: number; currency: 'BDT' } {
    if (val && typeof val === 'object' && 'amountMinor' in val) {
        return {
            amountMinor: Number((val as { amountMinor: unknown }).amountMinor) || 0,
            currency: 'BDT',
        };
    }
    return { amountMinor: Number(minorFallback) || 0, currency: 'BDT' };
}

function normalizeCartSummary(rawInput: unknown): CartSummary {
    const raw = (rawInput && typeof rawInput === 'object' ? rawInput : {}) as Record<string, any>;
    const rawItems: any[] = Array.isArray(raw.items) ? raw.items : [];

    const normalizedItems: CartSummary['items'] = rawItems.map((item) => {
        const availNum =
            typeof item.availableQuantity === 'object'
                ? Number(item.availableQuantity?.value ?? 0)
                : Number(item.availableQuantity ?? 0);
        const unit = String(item.unit ?? item.availableQuantity?.unit ?? 'unit');
        const listingStatus = String(item.status ?? 'ACTIVE').toUpperCase();
        const availability: 'AVAILABLE' | 'OUT_OF_STOCK' | 'UNAVAILABLE' =
            item.availability ??
            (listingStatus !== 'ACTIVE'
                ? 'UNAVAILABLE'
                : availNum <= 0
                  ? 'OUT_OF_STOCK'
                  : 'AVAILABLE');

        const rawListingType = String(item.listingType ?? 'IN_STOCK').toUpperCase();
        const listingType = (
            rawListingType === 'PRE_ORDER' || rawListingType === 'PREORDER'
                ? 'PREORDER'
                : 'HARVESTED'
        ) as CartSummary['items'][number]['listingType'];

        return {
            listingId: String(item.listingId ?? ''),
            title: item.title ?? item.cropName,
            cropName: String(item.cropName ?? item.title ?? 'Produce'),
            variety: item.variety ?? null,
            farmerId: String(item.farmerId ?? item.farmerName ?? 'farmer'),
            farmerName: String(item.farmerName ?? 'Verified Farmer'),
            farmId: String(item.farmId ?? item.farmName ?? 'farm'),
            farmName: String(item.farmName ?? ''),
            listingType,
            quantity: String(item.quantity ?? '1'),
            unit,
            unitPrice: toMoney(item.unitPrice, item.unitPriceMinor),
            lineTotal: toMoney(item.lineTotal, item.lineTotalMinor),
            availableQuantity:
                typeof item.availableQuantity === 'object' && item.availableQuantity !== null
                    ? {
                          value: String(item.availableQuantity.value ?? '0'),
                          unit: String(item.availableQuantity.unit ?? unit),
                      }
                    : {
                          value: String(item.availableQuantity ?? '0'),
                          unit,
                      },
            expectedHarvestDate: item.expectedHarvestDate ?? null,
            availability,
            priceChanged: Boolean(item.priceChanged),
            previousUnitPrice: item.previousUnitPrice ?? null,
            imageUrl: item.imageUrl ?? item.primaryImage ?? null,
        };
    });

    let groups: CartSummary['groups'];
    if (Array.isArray(raw.groups)) {
        groups = raw.groups;
    } else {
        const groupMap = new Map<string, CartSummary['groups'][number]>();
        for (const item of normalizedItems) {
            const key = item.farmerId || item.farmerName;
            const existing = groupMap.get(key) ?? {
                farmerId: key,
                farmerName: item.farmerName,
                farmName: item.farmName || undefined,
                items: [],
                subtotal: { amountMinor: 0, currency: 'BDT' },
            };
            existing.items.push(item);
            existing.subtotal.amountMinor += item.lineTotal.amountMinor;
            groupMap.set(key, existing);
        }
        groups = [...groupMap.values()];
    }

    const subtotal = toMoney(
        raw.subtotal,
        raw.subtotalMinor ??
            normalizedItems.reduce((sum, i) => sum + i.lineTotal.amountMinor, 0),
    );

    return {
        id: String(raw.id ?? ''),
        customerId: String(raw.customerId ?? ''),
        groups,
        items: normalizedItems,
        subtotal,
        itemCount:
            typeof raw.itemCount === 'number'
                ? raw.itemCount
                : normalizedItems.length,
        hasUnavailableItems:
            typeof raw.hasUnavailableItems === 'boolean'
                ? raw.hasUnavailableItems
                : normalizedItems.some((i) => i.availability !== 'AVAILABLE'),
        hasPriceChanges: Boolean(raw.hasPriceChanges),
    };
}

export async function getCart(signal?: AbortSignal): Promise<CartSummary> {
    const raw = await bffRequest<ApiResponse<CartSummary> | CartSummary>(
        '/cart',
        { method: 'GET', signal },
    );
    return normalizeCartSummary(unwrap(raw));
}

export async function upsertCartItem(
    listingId: string,
    quantity: string,
): Promise<CartSummary> {
    const raw = await bffRequest<ApiResponse<CartSummary> | CartSummary>(
        `/cart/items/${encodeURIComponent(listingId)}`,
        {
            method: 'PUT',
            body: JSON.stringify({ quantity }),
        },
    );
    return normalizeCartSummary(unwrap(raw));
}

export async function removeCartItem(listingId: string): Promise<CartSummary> {
    const raw = await bffRequest<ApiResponse<CartSummary> | CartSummary>(
        `/cart/items/${encodeURIComponent(listingId)}`,
        { method: 'DELETE' },
    );
    return normalizeCartSummary(unwrap(raw));
}

export async function clearCart(): Promise<CartSummary> {
    const raw = await bffRequest<ApiResponse<CartSummary> | CartSummary>(
        '/cart',
        { method: 'DELETE' },
    );
    return normalizeCartSummary(unwrap(raw));
}

function normalizeAddress(raw: any): DeliveryAddress {
    const addr = (raw && typeof raw === 'object' ? raw : {}) as Record<string, any>;
    return {
        id: String(addr.id ?? ''),
        recipient: String(addr.recipient ?? addr.recipientName ?? ''),
        phone: String(addr.phone ?? ''),
        line1: String(addr.line1 ?? addr.addressLine ?? ''),
        line2: addr.line2 ?? addr.upazila ?? null,
        city: String(addr.city ?? addr.division ?? addr.district ?? ''),
        district: String(addr.district ?? addr.division ?? ''),
        postalCode: String(addr.postalCode ?? ''),
        isDefault: Boolean(addr.isDefault),
    };
}

function normalizeCheckoutQuote(rawInput: any, fallbackAddressId: string): CheckoutQuote {
    const raw = (rawInput && typeof rawInput === 'object' ? rawInput : {}) as Record<string, any>;
    const rawGroups: any[] = Array.isArray(raw.groups) ? raw.groups : [];

    const groups = rawGroups.map((g) => {
        const items: any[] = Array.isArray(g.items) ? g.items : [];
        return {
            farmerId: String(g.farmerId ?? ''),
            farmerName: String(g.farmerName ?? 'Farmer'),
            items: items.map((item) => ({
                listingId: String(item.listingId ?? ''),
                title: item.title ?? item.cropName,
                cropName: String(item.cropName ?? item.title ?? 'Produce'),
                variety: item.variety ?? null,
                farmerId: String(g.farmerId ?? ''),
                farmerName: String(g.farmerName ?? 'Farmer'),
                farmId: String(g.farmId ?? ''),
                farmName: String(g.farmName ?? ''),
                listingType: (String(item.listingType ?? '').toUpperCase().includes('PRE')
                    ? 'PREORDER'
                    : 'HARVESTED') as CheckoutQuote['groups'][number]['items'][number]['listingType'],
                quantity: String(item.quantity ?? '1'),
                unit: String(item.unit ?? 'unit'),
                unitPrice: toMoney(item.unitPrice, item.unitPriceMinor),
                lineTotal: toMoney(item.lineTotal, item.lineTotalMinor),
                availableQuantity: {
                    value: String(item.quantity ?? '1'),
                    unit: String(item.unit ?? 'unit'),
                },
                expectedHarvestDate: item.expectedHarvestDate ?? null,
                availability: 'AVAILABLE' as const,
            })),
            productSubtotal: toMoney(g.productSubtotal, g.subtotalMinor),
            deliveryFee: toMoney(g.deliveryFee, g.deliveryFeeMinor),
        };
    });

    return {
        quoteId: String(raw.quoteId ?? ''),
        addressId: String(raw.addressId ?? raw.address?.id ?? fallbackAddressId),
        groups,
        productSubtotal: toMoney(raw.productSubtotal, raw.subtotalMinor),
        deliveryFee: toMoney(raw.deliveryFee, raw.deliveryFeeMinor),
        finalTotal: toMoney(raw.finalTotal, raw.totalMinor),
        expiresAt: String(raw.expiresAt ?? new Date(Date.now() + 15 * 60_000).toISOString()),
    };
}

function normalizeCheckoutSession(rawInput: any): CheckoutSession {
    const raw = (rawInput && typeof rawInput === 'object' ? rawInput : {}) as Record<string, any>;
    const rawOrders: any[] = Array.isArray(raw.orders) ? raw.orders : [];
    const totalMinor =
        typeof raw.totalMinor === 'number'
            ? raw.totalMinor
            : Math.round(Number(raw.total ?? 0) * 100);
    const statusStr = String(raw.state ?? raw.status ?? 'PENDING_PAYMENT').toUpperCase();
    const state = (
        statusStr === 'CANCELLED_OR_FAILED' ? 'FAILED' : statusStr
    ) as CheckoutSession['state'];
    const paymentStatus: CheckoutSession['paymentStatus'] =
        state === 'COMPLETED'
            ? 'PAID'
            : state === 'FAILED' || state === 'EXPIRED' || state === 'CANCELLED'
              ? 'FAILED'
              : 'PENDING';

    return {
        checkoutId: String(raw.checkoutId ?? raw.id ?? ''),
        state,
        paymentStatus: normalizePersistedPaymentStatus(raw.paymentStatus) ?? paymentStatus,
        addressSnapshot: normalizeAddress(raw.addressSnapshot ?? raw.address ?? {}),
        productSubtotal: toMoney(raw.productSubtotal, raw.subtotalMinor ?? totalMinor),
        deliveryFee: toMoney(raw.deliveryFee, raw.deliveryFeeMinor ?? 0),
        finalTotal: toMoney(raw.finalTotal, totalMinor),
        expiresAt: String(raw.expiresAt ?? ''),
        groups: Array.isArray(raw.groups) ? raw.groups : [],
        orders: rawOrders.map((o) => {
            const orderMinor = Math.round(Number(o.total ?? 0) * 100);
            const id = String(o.orderId ?? o.id ?? '');
            return {
                id,
                farmerId: String(o.farmerId ?? ''),
                farmerName: String(o.farmerName ?? 'Farmer'),
                status: String(o.orderStatus ?? o.status ?? 'PLACED'),
                total: toMoney(o.total, orderMinor),
            };
        }),
    };
}

/**
 * Normalizes a backend `PaymentStatus` wire value.
 * Returns null for values that are not part of the persisted enum.
 */
function normalizePersistedPaymentStatus(raw: unknown): PaymentStatus | null {
    if (raw === undefined || raw === null) return null;
    const s = String(raw).toUpperCase();
    if (
        s === 'PENDING' ||
        s === 'PAID' ||
        s === 'FAILED' ||
        s === 'REFUNDED' ||
        s === 'PARTIALLY_REFUNDED'
    ) {
        return s;
    }
    return null;
}

function normalizeSimulatedPayment(rawInput: any): SimulatedPaymentResult {
    const raw = (rawInput && typeof rawInput === 'object' ? rawInput : {}) as Record<string, any>;
    const rawOrders: any[] = Array.isArray(raw.orders) ? raw.orders : [];
    const statusStr = String(raw.status ?? raw.paymentStatus ?? '').toUpperCase();
    const isSuccess =
        statusStr === 'COMPLETED' || statusStr === 'SUCCESS' || statusStr === 'PAID';
    // Persisted backend PaymentStatus: a successful simulation is PAID.
    const paymentStatus: SimulatedPaymentResult['paymentStatus'] = isSuccess
        ? 'PAID'
        : 'FAILED';
    const outcome: PaymentOutcome = isSuccess ? 'SUCCESS' : 'FAIL';

    return {
        checkoutId: String(raw.checkoutId ?? ''),
        paymentId: String(raw.orders?.[0]?.paymentId ?? raw.paymentId ?? ''),
        paymentStatus,
        outcome,
        state: isSuccess ? 'COMPLETED' : 'FAILED',
        orders: rawOrders.map((o) => {
            const orderMinor = Math.round(Number(o.total ?? 0) * 100);
            const id = String(o.orderId ?? o.id ?? '');
            return {
                id,
                farmerId: String(o.farmerId ?? ''),
                farmerName: o.farmerName ?? 'Farmer',
                status: String(o.orderStatus ?? o.status ?? 'PLACED'),
                total: toMoney(o.total, orderMinor),
            };
        }),
    };
}

export async function getDeliveryAddresses(
    signal?: AbortSignal,
): Promise<DeliveryAddress[]> {
    const raw = await bffRequest<
        ApiResponse<DeliveryAddress[]> | DeliveryAddress[]
    >('/addresses', { method: 'GET', signal });
    const data = unwrap(raw);
    return Array.isArray(data) ? data.map(normalizeAddress) : [];
}

export async function createDeliveryAddress(
    payload: CreateAddressPayload,
): Promise<DeliveryAddress> {
    const backendPayload = {
        recipientName: payload.recipient,
        phone: payload.phone,
        division: payload.city,
        district: payload.district,
        addressLine: payload.line2 ? `${payload.line1}, ${payload.line2}` : payload.line1,
        postalCode: payload.postalCode,
        isDefault: true,
    };

    const raw = await bffRequest<
        ApiResponse<DeliveryAddress> | DeliveryAddress
    >('/addresses', {
        method: 'POST',
        body: JSON.stringify(backendPayload),
    });
    return normalizeAddress(unwrap(raw));
}

export async function createCheckoutQuote(
    addressId: string,
): Promise<CheckoutQuote> {
    const raw = await bffRequest<ApiResponse<CheckoutQuote> | CheckoutQuote>(
        '/checkout/quote',
        {
            method: 'POST',
            body: JSON.stringify({ addressId }),
        },
    );
    return normalizeCheckoutQuote(unwrap(raw), addressId);
}

export async function createCheckoutSession(
    payload: { addressId: string; quoteId: string },
    idempotencyKey: string,
): Promise<CheckoutSession> {
    const raw = await bffRequest<ApiResponse<CheckoutSession> | CheckoutSession>(
        '/checkout',
        {
            method: 'POST',
            idempotencyKey,
            body: JSON.stringify(payload),
        },
    );
    return normalizeCheckoutSession(unwrap(raw));
}

export async function getCheckoutSession(
    checkoutId: string,
    signal?: AbortSignal,
): Promise<CheckoutSession> {
    const raw = await bffRequest<ApiResponse<CheckoutSession> | CheckoutSession>(
        `/checkout/${encodeURIComponent(checkoutId)}`,
        { method: 'GET', signal },
    );
    return normalizeCheckoutSession(unwrap(raw));
}

export async function cancelCheckoutSession(
    checkoutId: string,
): Promise<CheckoutSession> {
    const raw = await bffRequest<ApiResponse<CheckoutSession> | CheckoutSession>(
        `/checkout/${encodeURIComponent(checkoutId)}/cancel`,
        { method: 'POST' },
    );
    return normalizeCheckoutSession(unwrap(raw));
}

export async function simulateCheckoutPayment(
    checkoutId: string,
    outcome: PaymentOutcome,
    idempotencyKey: string,
): Promise<SimulatedPaymentResult> {
    const backendOutcome = outcome === 'SUCCESS' ? 'SUCCESS' : 'FAIL';
    const raw = await bffRequest<
        ApiResponse<SimulatedPaymentResult> | SimulatedPaymentResult
    >(`/payments/${encodeURIComponent(checkoutId)}/simulate`, {
        method: 'POST',
        idempotencyKey,
        body: JSON.stringify({
            outcome: backendOutcome,
            paymentMethod: 'SIMULATED',
        }),
    });
    return normalizeSimulatedPayment(unwrap(raw));
}
