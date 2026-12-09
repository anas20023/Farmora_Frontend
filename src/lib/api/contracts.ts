/**
 * Shared API & integration contracts aligned with doc/shared/API-CONTRACT.md
 */

export type DomainRole = 'FARMER' | 'CUSTOMER' | 'ADMIN';

export type ApiListingType = 'HARVESTED' | 'PREORDER';

export type OrderStatus =
    | 'PLACED'
    | 'CONFIRMED'
    | 'PROCESSING'
    | 'PREPARING'
    | 'HARVESTED'
    | 'PACKED'
    | 'OUT_FOR_DELIVERY'
    | 'DELIVERED'
    | 'REJECTED'
    | 'CANCELLED'
    | 'REFUNDED';

export type PaymentStatus =
    | 'PENDING'
    | 'PAID'
    | 'SUCCESSFUL'
    | 'FAILED'
    | 'REFUNDED'
    | 'PARTIALLY_REFUNDED';

export type DeliveryStatus =
    | 'PENDING'
    | 'UNASSIGNED'
    | 'ASSIGNED'
    | 'DISPATCHED'
    | 'OUT_FOR_DELIVERY'
    | 'DELIVERED'
    | 'FAILED'
    | 'CANCELLED';

export interface Money {
    amountMinor: number;
    currency: 'BDT';
}

export interface Quantity {
    value: string;
    unit: string;
}

export interface ApiResponse<T> {
    data: T;
}

export interface Paginated<T> {
    data: T[];
    meta: {
        page: number;
        limit: number;
        total: number;
    };
}

export interface ApiErrorDetail {
    code?: string;
    message?: string;
    details?: Record<string, string | string[]>;
    requestId?: string;
}

export interface ApiErrorEnvelope {
    error?: ApiErrorDetail | string;
    message?: string;
}

/**
 * Formats integer minor unit BDT amount (e.g. 6500 -> "৳65.00" or "৳65").
 * Avoids floating-point monetary arithmetic.
 */
export function formatBdtMinor(amountMinor: number, includeDecimals = true): string {
    const negative = amountMinor < 0;
    const abs = Math.abs(Math.trunc(amountMinor));
    const major = Math.floor(abs / 100);
    const minor = abs % 100;
    const majorFormatted = major.toLocaleString('en-US');

    if (!includeDecimals && minor === 0) {
        return `${negative ? '-' : ''}৳${majorFormatted}`;
    }

    return `${negative ? '-' : ''}৳${majorFormatted}.${String(minor).padStart(2, '0')}`;
}
