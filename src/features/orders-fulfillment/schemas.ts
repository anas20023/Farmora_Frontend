import type { OrderStatus } from '@/lib/api/contracts';

/**
 * Canonical forward fulfillment stages, mirroring the backend `OrderStatus`
 * Prisma enum. Cancellation and refund are exceptional terminal outcomes and
 * are intentionally NOT modelled as forward stages.
 */
export const ORDER_FORWARD_STAGES: ReadonlyArray<{
    key: OrderStatus;
    label: string;
}> = [
    { key: 'PLACED', label: 'Order Placed' },
    { key: 'CONFIRMED', label: 'Confirmed' },
    { key: 'PROCESSING', label: 'Processing' },
    { key: 'HARVESTED', label: 'Harvested' },
    { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
    { key: 'DELIVERED', label: 'Delivered' },
];

/** Terminal / exceptional order outcomes that stop the forward timeline. */
export const ORDER_TERMINAL_STATUSES: ReadonlyArray<OrderStatus> = [
    'CANCELLED',
    'REFUNDED',
];

/**
 * Index of `status` within the canonical forward stage list.
 * Returns -1 for terminal outcomes that are not forward stages.
 */
export function getOrderStageIndex(status: OrderStatus): number {
    return ORDER_FORWARD_STAGES.findIndex((s) => s.key === status);
}

/**
 * Customer cancellation eligibility, mirroring the backend guard in
 * `requestOrderCancellation` (eligible through HARVESTED).
 */
export function canRequestCustomerCancellation(status: OrderStatus): boolean {
    return (
        status === 'PLACED' ||
        status === 'CONFIRMED' ||
        status === 'PROCESSING' ||
        status === 'HARVESTED'
    );
}

/**
 * True when the order reached a terminal, non-forward outcome.
 */
export function isTerminalOrderStatus(status: OrderStatus): boolean {
    return ORDER_TERMINAL_STATUSES.includes(status);
}
