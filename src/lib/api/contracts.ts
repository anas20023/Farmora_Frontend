/**
 * Shared API & integration contracts aligned with doc/shared/API-CONTRACT.md
 */

/**
 * Canonical system roles as persisted in `auth."user".role`.
 *
 * These are the exact lowercase strings written by Better Auth's `admin()`
 * plugin and read by the backend `requireRole` middleware. Filters and
 * `<select>` options must send these values verbatim — a mismatch makes the
 * filter match nothing and can persist a role no authorization check accepts.
 */
export const SYSTEM_ROLES = ['user', 'farmer', 'buyer', 'admin'] as const;

export type SystemRole = (typeof SYSTEM_ROLES)[number];

export const DEFAULT_SYSTEM_ROLE: SystemRole = 'user';

/**
 * Normalizes any stored role value to the canonical lowercase vocabulary.
 * Legacy uppercase values (`FARMER`, `CUSTOMER`, `ADMIN`) map onto their
 * stored equivalents so historical rows remain addressable.
 */
export function normalizeSystemRole(value: unknown): SystemRole {
    if (typeof value !== 'string') return DEFAULT_SYSTEM_ROLE;
    const normalized = value.trim().toLowerCase();
    if (normalized === 'customer') return 'buyer';
    return (SYSTEM_ROLES as readonly string[]).includes(normalized)
        ? (normalized as SystemRole)
        : DEFAULT_SYSTEM_ROLE;
}

/**
 * @deprecated Legacy display-oriented role alias. Use {@link SystemRole} for
 * anything that is persisted, filtered, or sent to the backend.
 */
export type DomainRole = SystemRole;

/**
 * Presentation-only listing type alias.
 * The wire contract is the backend `ListingType` enum: IN_STOCK | PRE_ORDER.
 * Translation happens exclusively at the API boundary (see features/marketplace/api.ts).
 */
export type ApiListingType = 'HARVESTED' | 'PREORDER';

/** Wire values of the backend `OrderStatus` Prisma enum. */
export const ORDER_STATUSES = [
    'PLACED',
    'CONFIRMED',
    'PROCESSING',
    'HARVESTED',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
    'CANCELLED',
    'REFUNDED',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

/**
 * Server-authorized order actions. These are NOT order statuses; they are the
 * business operations the backend exposes via `allowedActions`.
 */
export const ORDER_ACTIONS = [
    'ACCEPT',
    'REJECT',
    'MARK_PROCESSING',
    'MARK_HARVESTED',
    'DISPATCH',
    'MARK_DELIVERED',
    'REQUEST_CANCELLATION',
    'REVIEW_ITEM',
    'RATE_FARMER',
] as const;

export type OrderAction = (typeof ORDER_ACTIONS)[number];

/** Wire values of the backend `PaymentStatus` Prisma enum. */
export const PAYMENT_STATUSES = [
    'PENDING',
    'PAID',
    'FAILED',
    'REFUNDED',
    'PARTIALLY_REFUNDED',
] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

/** Wire values of the backend `DeliveryStatus` Prisma enum. */
export const DELIVERY_STATUSES = [
    'PENDING',
    'ASSIGNED',
    'DISPATCHED',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
    'FAILED',
    'CANCELLED',
] as const;

export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number];

export function isOrderStatus(value: unknown): value is OrderStatus {
    return typeof value === 'string' && (ORDER_STATUSES as readonly string[]).includes(value);
}

export function isOrderAction(value: unknown): value is OrderAction {
    return typeof value === 'string' && (ORDER_ACTIONS as readonly string[]).includes(value);
}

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
