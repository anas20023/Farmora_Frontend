import assert from 'node:assert/strict';
import { test } from 'node:test';

/**
 * Frontend contract regression tests for the overview analytics charts.
 *
 * These would have FAILED against the pre-chart code, where:
 *  - the analytics report was typed `Record<string, any>`, so nothing
 *    enforced that the frontend read the same field names the backend
 *    actually returns (`realizedGrossSalesMinor` vs `totalGmvMinor`, etc.);
 *  - the analytics view rendered raw tables and the raw report object, so a
 *    period label, a money axis or an unavailable indicator had no defined
 *    behaviour at all;
 *  - an unavailable sustainability indicator (`value: null`) could easily
 *    have been plotted as a zero, which would misrepresent it as measured.
 */

const {
    formatPeriodLabel,
    toTrendData,
    toSpendTrendData,
    toBreakdown,
    toCropPerformance,
    toInventoryBreakdown,
    toIndicatorData,
    countUnavailableIndicators,
    toQueueData,
} = await import('../features/analytics/components/chart-data.ts');

// Imported from the pure `.ts` formatter module: the node test runner cannot
// load `.tsx` (no JSX transform), and the formatters must stay render-free.
const { formatAxisAmount, formatAmount } = await import(
    '../features/analytics/components/chart-format.ts'
);

test('period labels are shortened for a chart axis', () => {
    assert.equal(formatPeriodLabel('2026-01-12'), '12 Jan');
    assert.equal(formatPeriodLabel('2026-12-31'), '31 Dec');
    assert.equal(formatPeriodLabel('2026-01'), 'Jan 2026');
    assert.equal(formatPeriodLabel('2026-12'), 'Dec 2026');
});

test('an unrecognised period is passed through rather than dropped', () => {
    assert.equal(formatPeriodLabel('not-a-period'), 'not-a-period');
    assert.equal(formatPeriodLabel(''), '');
});

test('the farmer sales series maps to the backend field names', () => {
    const rows = toTrendData([
        {
            period: '2026-01-10',
            orderCount: 3,
            grossRevenueMinor: 500_000,
            grossRevenue: 5_000,
            commissionMinor: 50_000,
            commission: 500,
            netRevenueMinor: 450_000,
            netRevenue: 4_500,
            deliveryFeeMinor: 20_000,
            deliveryFee: 200,
        },
    ]);

    assert.equal(rows.length, 1);
    assert.equal(rows[0].label, '10 Jan');
    assert.equal(rows[0].orderCount, 3);
    assert.equal(rows[0].grossMinor, 500_000);
    assert.equal(rows[0].netMinor, 450_000);
    assert.equal(rows[0].feeMinor, 20_000);
});

test('the buyer spend series maps subtotal and total separately', () => {
    const rows = toSpendTrendData([
        {
            period: '2026-02-01',
            orderCount: 2,
            subtotalMinor: 300_000,
            subtotal: 3_000,
            deliveryFeeMinor: 15_000,
            deliveryFee: 150,
            totalMinor: 315_000,
            total: 3_150,
        },
    ]);

    assert.equal(rows[0].grossMinor, 300_000);
    assert.equal(rows[0].feeMinor, 15_000);
    assert.equal(rows[0].totalMinor, 315_000);
});

test('a status breakdown is sorted by count, largest first', () => {
    const rows = toBreakdown({ PLACED: 3, DELIVERED: 9, CANCELLED: 1 });
    assert.deepEqual(
        rows.map((r) => r.name),
        ['DELIVERED', 'PLACED', 'CANCELLED'],
    );
});

test('an explicit status order takes precedence over the count sort', () => {
    const rows = toBreakdown(
        { CANCELLED: 5, DELIVERED: 1, PLACED: 2 },
        ['PLACED', 'DELIVERED', 'CANCELLED'],
    );
    assert.deepEqual(
        rows.map((r) => r.name),
        ['PLACED', 'DELIVERED', 'CANCELLED'],
    );
});

test('an empty breakdown produces no rows so the chart can show its empty state', () => {
    assert.deepEqual(toBreakdown({}), []);
});

test('crop performance combines the crop name with its unit', () => {
    const rows = toCropPerformance([
        {
            cropName: 'Aman Rice',
            unit: 'kg',
            totalQuantity: 120,
            orderCount: 4,
            grossRevenueMinor: 240_000,
            grossRevenue: 2_400,
            avgUnitPriceMinor: 2_000,
            avgUnitPrice: 20,
        },
        {
            cropName: 'Aman Rice',
            unit: 'quintal',
            totalQuantity: 3,
            orderCount: 1,
            grossRevenueMinor: 150_000,
            grossRevenue: 1_500,
            avgUnitPriceMinor: 5_000,
            avgUnitPrice: 50,
        },
    ]);

    // Two crops of the same name in different units must not collide.
    assert.equal(rows.length, 2);
    assert.equal(rows[0].name, 'Aman Rice (kg)');
    assert.equal(rows[1].name, 'Aman Rice (quintal)');
});

test('crop performance respects the row limit', () => {
    const many = Array.from({ length: 20 }, (_, index) => ({
        cropName: `Crop ${index}`,
        unit: 'kg',
        totalQuantity: index,
        orderCount: 1,
        grossRevenueMinor: index * 100,
        grossRevenue: index,
        avgUnitPriceMinor: 100,
        avgUnitPrice: 1,
    }));

    assert.equal(toCropPerformance(many, 8).length, 8);
});

test('inventory by unit keeps available and listed quantities distinct', () => {
    const rows = toInventoryBreakdown([
        { unit: 'kg', activeListings: 3, availableQuantity: 40, listedQuantity: 60 },
    ]);

    assert.equal(rows[0].unit, 'kg');
    assert.equal(rows[0].available, 40);
    assert.equal(rows[0].listed, 60);
});

test('an unavailable sustainability indicator is excluded, never plotted as zero', () => {
    const rows = toIndicatorData([
        { key: 'coverage', label: 'Logging coverage', value: 72, unit: '%' },
        { key: 'yield', label: 'Yield per hectare', value: null, unit: 't/ha' },
        { key: 'preorder', label: 'Pre-order committed', value: 40.5, unit: '%' },
    ]);

    assert.equal(rows.length, 2);
    assert.ok(
        rows.every((row) => typeof row.value === 'number'),
        'Only measured indicators may be plotted.',
    );
    assert.ok(
        !rows.some((row) => row.name === 'Yield per hectare'),
        'An indicator with a null value must not be charted.',
    );
});

test('unavailable indicators are counted so the UI can disclose them', () => {
    const count = countUnavailableIndicators([
        { key: 'a', label: 'A', value: 1 },
        { key: 'b', label: 'B', value: null },
        { key: 'c', label: 'C', value: null },
    ]);

    assert.equal(count, 2);
});

test('the admin queue counts combine open and in-review disputes', () => {
    const rows = toQueueData({
        range: { from: null, to: null },
        summary: {
            totalPlacedOrders: 0,
            committedPaidOrders: 0,
            realizedDeliveredOrders: 0,
            committedGrossSalesMinor: 0,
            committedGrossSales: 0,
            realizedGrossSalesMinor: 0,
            realizedGrossSales: 0,
            platformCommissionMinor: 0,
            platformCommission: 0,
            farmerNetRevenueMinor: 0,
            farmerNetRevenue: 0,
            deliveryFeesCollectedMinor: 0,
            deliveryFeesCollected: 0,
            currency: 'BDT',
            averageOrderSubtotalMinor: 0,
            averageOrderSubtotal: 0,
        },
        queues: {
            pendingFarmerVerifications: 4,
            pendingBuyerVerifications: 2,
            ordersByStatus: {},
            listingsByStatus: {},
            disputesByStatus: { OPEN: 3, IN_REVIEW: 1, RESOLVED: 9 },
        },
        timeSeries: [],
        topCropsByUnit: [],
    });

    const disputes = rows.find((r) => r.name === 'Open disputes');
    assert.equal(disputes?.value, 4);
    assert.equal(rows.find((r) => r.name === 'Farmer verifications')?.value, 4);
});

test('money is rendered from minor units, not from a pre-formatted string', () => {
    // 500_000 poisha = 5,000 BDT
    assert.equal(formatAmount(500_000), '৳5,000');
    assert.equal(formatAmount(123_456), '৳1,234.56');
    assert.equal(formatAmount(0), '৳0');
});

test('axis amounts are shortened so a wide axis stays readable', () => {
    assert.equal(formatAxisAmount(500_000), '5.0k');
    assert.equal(formatAxisAmount(150_000_000), '1.5M');
    assert.equal(formatAxisAmount(50_000), '500');
});
