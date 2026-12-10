import type { OrderAction, OrderStatus } from '@/lib/api/contracts';

/**
 * Which backend operation fulfils each server-authorized order action.
 * `DISPATCH` and `MARK_DELIVERED` are fulfilled by the guarded delivery
 * endpoints (admin-only), never by the generic order-status endpoint.
 */
export type OrderActionOperation =
    | { kind: 'accept' }
    | { kind: 'reject' }
    | { kind: 'status'; targetStatus: OrderStatus }
    | { kind: 'dispatch' }
    | { kind: 'markDelivered' }
    | { kind: 'requestCancellation' }
    | { kind: 'reviewItem' }
    | { kind: 'rateFarmer' };

/**
 * Centralized action-to-operation mapping. Components must never compare an
 * action name against an order status, and must never inline these literals.
 */
export const ORDER_ACTION_OPERATIONS: Readonly<Record<OrderAction, OrderActionOperation>> =
    {
        ACCEPT: { kind: 'accept' },
        REJECT: { kind: 'reject' },
        MARK_PROCESSING: { kind: 'status', targetStatus: 'PROCESSING' },
        MARK_HARVESTED: { kind: 'status', targetStatus: 'HARVESTED' },
        DISPATCH: { kind: 'dispatch' },
        MARK_DELIVERED: { kind: 'markDelivered' },
        REQUEST_CANCELLATION: { kind: 'requestCancellation' },
        REVIEW_ITEM: { kind: 'reviewItem' },
        RATE_FARMER: { kind: 'rateFarmer' },
    };

/**
 * Actions that require administrative (admin-only) fulfillment authority.
 * Farmers must never be granted these.
 */
export const ADMIN_ONLY_ORDER_ACTIONS: ReadonlyArray<OrderAction> = [
    'DISPATCH',
    'MARK_DELIVERED',
];

/**
 * Actions a farmer (order owner) is allowed to perform.
 */
export const FARMER_ORDER_ACTIONS: ReadonlyArray<OrderAction> = [
    'ACCEPT',
    'REJECT',
    'MARK_PROCESSING',
    'MARK_HARVESTED',
];

/**
 * Actions a buyer (order customer) is allowed to perform.
 */
export const BUYER_ORDER_ACTIONS: ReadonlyArray<OrderAction> = [
    'REQUEST_CANCELLATION',
    'REVIEW_ITEM',
    'RATE_FARMER',
];

/**
 * Returns the operation for `action`, or null when the action is not part of
 * the canonical contract (defensive against unexpected server payloads).
 */
export function getOrderActionOperation(
    action: OrderAction,
): OrderActionOperation | null {
    return ORDER_ACTION_OPERATIONS[action] ?? null;
}

/**
 * Filters a server-provided `allowedActions` list down to the actions the
 * current viewer role may actually execute, preserving the least-privilege
 * policy: farmers never receive delivery administration, buyers never receive
 * farmer or admin mutations.
 */
export function filterActionsByRole(
    allowedActions: readonly string[],
    role: 'buyer' | 'farmer' | 'admin',
): OrderAction[] {
    const known = new Set<string>([
        ...FARMER_ORDER_ACTIONS,
        ...ADMIN_ONLY_ORDER_ACTIONS,
        ...BUYER_ORDER_ACTIONS,
    ]);

    return allowedActions.filter((action): action is OrderAction => {
        if (!known.has(action)) return false;
        if (role === 'admin') return true;
        if (role === 'farmer') {
            return FARMER_ORDER_ACTIONS.includes(action as OrderAction);
        }
        return BUYER_ORDER_ACTIONS.includes(action as OrderAction);
    });
}
