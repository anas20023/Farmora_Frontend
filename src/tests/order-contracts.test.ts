import assert from 'node:assert/strict';
import { test } from 'node:test';

/**
 * Frontend contract regression tests for the order/fulfillment recovery.
 *
 * These tests exercise the pure contract modules (no React/DOM needed) and
 * would have FAILED against the pre-recovery code, where:
 *  - the timeline contained PREPARING / PACKED instead of PROCESSING;
 *  - unsupported order statuses were emitted by the shared contracts;
 *  - actions were compared against status values;
 *  - cancellation results were normalized as complete order DTOs.
 */

const {
    ORDER_STATUSES,
    ORDER_ACTIONS,
    PAYMENT_STATUSES,
    DELIVERY_STATUSES,
    isOrderStatus,
    isOrderAction,
} = await import('../lib/api/contracts.ts');

const {
    ORDER_FORWARD_STAGES,
    ORDER_TERMINAL_STATUSES,
    getOrderStageIndex,
    canRequestCustomerCancellation,
    isTerminalOrderStatus,
} = await import('../features/orders-fulfillment/schemas.ts');

const {
    ORDER_ACTION_OPERATIONS,
    ADMIN_ONLY_ORDER_ACTIONS,
    FARMER_ORDER_ACTIONS,
    BUYER_ORDER_ACTIONS,
    getOrderActionOperation,
    filterActionsByRole,
} = await import('../features/orders-fulfillment/actions.ts');

const {
    mapListingType,
    toBackendListingType,
    ContractViolationError,
} = await import('../features/orders-fulfillment/api.ts');

// ─── Contract: canonical order statuses ──────────────────────────────────────

test('order status contract matches the backend Prisma enum', () => {
    assert.deepEqual([...ORDER_STATUSES], [
        'PLACED',
        'CONFIRMED',
        'PROCESSING',
        'HARVESTED',
        'OUT_FOR_DELIVERY',
        'DELIVERED',
        'CANCELLED',
        'REFUNDED',
    ]);
});

test('obsolete order statuses are absent from the contract', () => {
    for (const removed of ['PREPARING', 'PACKED', 'REJECTED']) {
        assert.equal(
            (ORDER_STATUSES as readonly string[]).includes(removed),
            false,
            `'${removed}' must not be a valid order status`,
        );
        assert.equal(isOrderStatus(removed), false);
    }
});

test('payment status contract matches the backend Prisma enum', () => {
    assert.deepEqual([...PAYMENT_STATUSES], [
        'PENDING',
        'PAID',
        'FAILED',
        'REFUNDED',
        'PARTIALLY_REFUNDED',
    ]);
    // `SUCCESSFUL` is a payment OUTCOME, not a persisted payment status.
    assert.equal((PAYMENT_STATUSES as readonly string[]).includes('SUCCESSFUL'), false);
});

test('delivery status contract matches the backend Prisma enum', () => {
    assert.deepEqual([...DELIVERY_STATUSES], [
        'PENDING',
        'ASSIGNED',
        'DISPATCHED',
        'OUT_FOR_DELIVERY',
        'DELIVERED',
        'FAILED',
        'CANCELLED',
    ]);
    // `UNASSIGNED` was never a backend enum value.
    assert.equal((DELIVERY_STATUSES as readonly string[]).includes('UNASSIGNED'), false);
});

test('isOrderStatus / isOrderAction validate known values only', () => {
    assert.equal(isOrderStatus('PROCESSING'), true);
    assert.equal(isOrderStatus('PREPARING'), false);
    assert.equal(isOrderAction('MARK_PROCESSING'), true);
    assert.equal(isOrderAction('MARK_PACKED'), false);
});

// ─── Contract: canonical timeline ───────────────────────────────────────────

test('timeline contains PROCESSING and no PREPARING or PACKED', () => {
    const keys: string[] = ORDER_FORWARD_STAGES.map((s) => s.key);
    assert.ok(keys.includes('PROCESSING'), 'PROCESSING must be a timeline stage');
    assert.equal(keys.includes('PREPARING'), false);
    assert.equal(keys.includes('PACKED'), false);
    assert.equal(keys.includes('REJECTED'), false);
});

test('timeline follows the backend forward lifecycle in order', () => {
    assert.deepEqual(
        ORDER_FORWARD_STAGES.map((s) => s.key),
        [
            'PLACED',
            'CONFIRMED',
            'PROCESSING',
            'HARVESTED',
            'OUT_FOR_DELIVERY',
            'DELIVERED',
        ],
    );
});

test('PROCESSING produces a valid timeline index', () => {
    assert.equal(getOrderStageIndex('PROCESSING'), 2);
    assert.equal(getOrderStageIndex('PLACED'), 0);
    assert.equal(getOrderStageIndex('DELIVERED'), 5);
});

test('cancellation and refund are terminal, not forward stages', () => {
    assert.deepEqual([...ORDER_TERMINAL_STATUSES], ['CANCELLED', 'REFUNDED']);
    assert.equal(isTerminalOrderStatus('CANCELLED'), true);
    assert.equal(isTerminalOrderStatus('REFUNDED'), true);
    assert.equal(isTerminalOrderStatus('DELIVERED'), false);
    assert.equal(getOrderStageIndex('CANCELLED'), -1);
    assert.equal(getOrderStageIndex('REFUNDED'), -1);
});

test('cancellation eligibility replaces PREPARING with PROCESSING', () => {
    assert.equal(canRequestCustomerCancellation('PLACED'), true);
    assert.equal(canRequestCustomerCancellation('CONFIRMED'), true);
    assert.equal(canRequestCustomerCancellation('PROCESSING'), true);
    assert.equal(canRequestCustomerCancellation('HARVESTED'), true);
    assert.equal(canRequestCustomerCancellation('OUT_FOR_DELIVERY'), false);
    assert.equal(canRequestCustomerCancellation('DELIVERED'), false);
});

// ─── Contract: action-to-operation mapping ───────────────────────────────────

test('every canonical action has exactly one operation', () => {
    for (const action of ORDER_ACTIONS) {
        const op = getOrderActionOperation(action);
        assert.ok(op, `action ${action} must have an operation`);
    }
    assert.equal(getOrderActionOperation('UNKNOWN' as never), null);
});

test('the exported operation map agrees with the lookup helper', () => {
    // The helper reads from the exported map, so a divergence between the two
    // would silently change every action's backend routing.
    assert.deepEqual(
        Object.keys(ORDER_ACTION_OPERATIONS).sort(),
        [...ORDER_ACTIONS].sort(),
    );
    for (const action of ORDER_ACTIONS) {
        assert.deepEqual(
            getOrderActionOperation(action),
            ORDER_ACTION_OPERATIONS[action],
            `operation for ${action} must match the exported map`,
        );
    }
});

test('MARK_PROCESSING maps to PROCESSING', () => {
    const op = getOrderActionOperation('MARK_PROCESSING');
    assert.deepEqual(op, { kind: 'status', targetStatus: 'PROCESSING' });
});

test('MARK_HARVESTED maps to HARVESTED', () => {
    const op = getOrderActionOperation('MARK_HARVESTED');
    assert.deepEqual(op, { kind: 'status', targetStatus: 'HARVESTED' });
});

test('DISPATCH uses the guarded delivery fulfillment operation', () => {
    const op = getOrderActionOperation('DISPATCH');
    assert.deepEqual(op, { kind: 'dispatch' });
    // It must NOT be routed through the generic order-status endpoint.
    assert.notDeepEqual(op, { kind: 'status', targetStatus: 'OUT_FOR_DELIVERY' });
});

test('MARK_DELIVERED uses the guarded delivery fulfillment operation', () => {
    const op = getOrderActionOperation('MARK_DELIVERED');
    assert.deepEqual(op, { kind: 'markDelivered' });
    assert.notDeepEqual(op, { kind: 'status', targetStatus: 'DELIVERED' });
});

test('action names are never equal to order statuses', () => {
    for (const action of ORDER_ACTIONS) {
        assert.equal(
            (ORDER_STATUSES as readonly string[]).includes(action),
            false,
            `action '${action}' collides with an order status`,
        );
    }
});

test('role filtering preserves least privilege', () => {
    const all = [...ORDER_ACTIONS];

    // Farmers never receive delivery administration.
    const farmer = filterActionsByRole(all, 'farmer');
    assert.equal(farmer.includes('DISPATCH'), false);
    assert.equal(farmer.includes('MARK_DELIVERED'), false);
    assert.ok(farmer.includes('ACCEPT'));
    assert.ok(farmer.includes('MARK_PROCESSING'));

    // Buyers never receive farmer or admin mutations.
    const buyer = filterActionsByRole(all, 'buyer');
    assert.equal(buyer.includes('ACCEPT'), false);
    assert.equal(buyer.includes('REJECT'), false);
    assert.equal(buyer.includes('MARK_HARVESTED'), false);
    assert.equal(buyer.includes('DISPATCH'), false);
    assert.ok(buyer.includes('REQUEST_CANCELLATION'));

    // Admins receive everything.
    const admin = filterActionsByRole(all, 'admin');
    assert.equal(admin.length, all.length);
});

test('unknown server actions are dropped', () => {
    const filtered = filterActionsByRole(['ACCEPT', 'LEGACY_PACK', 'DISPATCH'], 'admin');
    assert.deepEqual(filtered, ['ACCEPT', 'DISPATCH']);
});

test('admin-only actions are exactly the delivery operations', () => {
    assert.deepEqual([...ADMIN_ONLY_ORDER_ACTIONS], ['DISPATCH', 'MARK_DELIVERED']);
    for (const action of ADMIN_ONLY_ORDER_ACTIONS) {
        assert.equal(FARMER_ORDER_ACTIONS.includes(action), false);
    }
    for (const action of BUYER_ORDER_ACTIONS) {
        assert.equal(FARMER_ORDER_ACTIONS.includes(action), false);
    }
});

// ─── Contract: listing type translation boundary ─────────────────────────────

test('listing types translate through one validated boundary', () => {
    assert.equal(mapListingType('IN_STOCK'), 'HARVESTED');
    assert.equal(mapListingType('PRE_ORDER'), 'PREORDER');
    // Presentation aliases never reach the backend.
    assert.equal(toBackendListingType('HARVESTED'), 'IN_STOCK');
    assert.equal(toBackendListingType('PREORDER'), 'PRE_ORDER');
});

test('unknown listing types are rejected rather than silently defaulted', () => {
    assert.throws(() => mapListingType('WEIRD'), ContractViolationError);
});

// ─── Contract: mutation response typing ──────────────────────────────────────

test('cancellation results are not normalized as complete orders', async () => {
    const source = await import('node:fs/promises');
    const path = await import('node:path');
    const file = path.join(
        process.cwd(),
        'src/features/orders-fulfillment/api.ts',
    );
    const contents = await source.readFile(file, 'utf8');

    // The compact cancellation result must not be typed as an OrderDetailRecord.
    assert.ok(
        contents.includes('CancellationRequestResult'),
        'a dedicated cancellation request result type must exist',
    );
    assert.ok(
        !/requestOrderCancellation[\s\S]{0,400}Promise<OrderDetailRecord>/.test(
            contents,
        ),
        'requestOrderCancellation must not return an OrderDetailRecord',
    );

    // Every mutation must have its own response contract.
    for (const type of [
        'AcceptOrderResult',
        'RejectOrderResult',
        'UpdateOrderStatusResult',
        'CancellationRequestResult',
        'CancellationResolutionResult',
        'OrderDeliveryResult',
        'OrderPaymentResult',
        'PaymentResult',
    ]) {
        assert.ok(
            contents.includes(type),
            `response contract '${type}' must be declared`,
        );
    }
});

test('invalid API responses are surfaced instead of defaulted', async () => {
    const source = await import('node:fs/promises');
    const path = await import('node:path');
    const file = path.join(
        process.cwd(),
        'src/features/orders-fulfillment/api.ts',
    );
    const contents = await source.readFile(file, 'utf8');

    // No manufacturing of default PLACED statuses or empty identifiers.
    assert.equal(
        /status:\s*'PLACED'\s*[,}]/.test(contents),
        false,
        'must not manufacture a default PLACED status',
    );
    assert.ok(
        contents.includes('ContractViolationError'),
        'invalid payloads must raise a contract violation',
    );
    assert.ok(
        contents.includes('requireString'),
        'required fields must be validated',
    );
});
