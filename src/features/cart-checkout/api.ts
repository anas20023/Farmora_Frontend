import { bffRequest } from '@/lib/api/bff-client';
import type { ApiResponse } from '@/lib/api/contracts';
import type {
    CartSummary,
    CheckoutQuote,
    CheckoutSession,
    CreateAddressPayload,
    DeliveryAddress,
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

export async function getCart(signal?: AbortSignal): Promise<CartSummary> {
    const raw = await bffRequest<ApiResponse<CartSummary> | CartSummary>(
        '/cart',
        { method: 'GET', signal },
    );
    return unwrap(raw);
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
    return unwrap(raw);
}

export async function removeCartItem(listingId: string): Promise<CartSummary> {
    const raw = await bffRequest<ApiResponse<CartSummary> | CartSummary>(
        `/cart/items/${encodeURIComponent(listingId)}`,
        { method: 'DELETE' },
    );
    return unwrap(raw);
}

export async function getDeliveryAddresses(
    signal?: AbortSignal,
): Promise<DeliveryAddress[]> {
    const raw = await bffRequest<
        ApiResponse<DeliveryAddress[]> | DeliveryAddress[]
    >('/addresses', { method: 'GET', signal });
    const data = unwrap(raw);
    return Array.isArray(data) ? data : [];
}

export async function createDeliveryAddress(
    payload: CreateAddressPayload,
): Promise<DeliveryAddress> {
    const raw = await bffRequest<
        ApiResponse<DeliveryAddress> | DeliveryAddress
    >('/addresses', {
        method: 'POST',
        body: JSON.stringify(payload),
    });
    return unwrap(raw);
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
    return unwrap(raw);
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
    return unwrap(raw);
}

export async function getCheckoutSession(
    checkoutId: string,
    signal?: AbortSignal,
): Promise<CheckoutSession> {
    const raw = await bffRequest<ApiResponse<CheckoutSession> | CheckoutSession>(
        `/checkout/${encodeURIComponent(checkoutId)}`,
        { method: 'GET', signal },
    );
    return unwrap(raw);
}

export async function cancelCheckoutSession(
    checkoutId: string,
): Promise<CheckoutSession> {
    const raw = await bffRequest<ApiResponse<CheckoutSession> | CheckoutSession>(
        `/checkout/${encodeURIComponent(checkoutId)}/cancel`,
        { method: 'POST' },
    );
    return unwrap(raw);
}

export async function simulateCheckoutPayment(
    checkoutId: string,
    outcome: 'SUCCESSFUL' | 'FAILED',
    idempotencyKey: string,
): Promise<SimulatedPaymentResult> {
    const raw = await bffRequest<
        ApiResponse<SimulatedPaymentResult> | SimulatedPaymentResult
    >(`/payments/${encodeURIComponent(checkoutId)}/simulate`, {
        method: 'POST',
        idempotencyKey,
        body: JSON.stringify({ outcome }),
    });
    return unwrap(raw);
}
