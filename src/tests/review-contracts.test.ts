import assert from 'node:assert/strict';
import { test } from 'node:test';

/**
 * Frontend contract regression tests for the two-way review feature.
 *
 * These would have FAILED against the pre-recovery code, where:
 *  - the PUBLIC review type required `orderId` / `orderNumber`, which the
 *    backend public serializer never returns, so the listing page had to
 *    fabricate `orderId: 'static-order'` to satisfy the type;
 *  - the review status union contained a frontend-only `VISIBLE` value that
 *    does not exist in the backend `review_status` enum, so the admin
 *    moderation queue filtered on a status the API can never return;
 *  - the "My Reviews" list rendered `orderNumber.slice(...)` on a value that
 *    could be undefined, crashing the whole list.
 */

const { normalizePaginatedMyReviews } = await import(
    '../features/reviews/api.ts'
);

const { REVIEW_STATUSES, PUBLIC_REVIEW_FIELDS } = await import(
    '../features/reviews/schemas.ts'
);

test('the public review contract omits order identity', () => {
    assert.ok(
        !PUBLIC_REVIEW_FIELDS.includes('orderId'),
        'The public review contract must not expose orderId.',
    );
    assert.ok(
        !PUBLIC_REVIEW_FIELDS.includes('orderNumber'),
        'The public review contract must not expose orderNumber.',
    );
    assert.ok(
        !PUBLIC_REVIEW_FIELDS.includes('status'),
        'The public review contract must not expose the moderation status.',
    );
    assert.ok(
        !PUBLIC_REVIEW_FIELDS.includes('reviewerId'),
        'The public review contract must not expose the reviewer id.',
    );
});

test('the review status union matches the backend enum exactly', () => {
    assert.deepEqual(
        [...REVIEW_STATUSES].sort(),
        ['HIDDEN', 'PENDING', 'PUBLISHED', 'REMOVED'],
        'The frontend review statuses must mirror the backend review_status enum.',
    );
    assert.ok(
        !REVIEW_STATUSES.includes('VISIBLE' as never),
        'VISIBLE is not a backend review status and must be removed.',
    );
});

test('the own-reviews normalizer rejects a row without order identity', () => {
    // The backend internal serializer always returns orderId/orderNumber.
    // A payload that omits them is a contract violation and must be reported
    // rather than silently defaulted to an empty string — the empty string
    // is what previously produced the `undefined.slice(...)` crash.
    assert.throws(
        () =>
            normalizePaginatedMyReviews(
                {
                    data: [
                        {
                            id: 'review-1',
                            kind: 'PRODUCT',
                            customerId: 'buyer-1',
                            authorName: 'Ayesha',
                            farmerId: 'farmer-1',
                            rating: 5,
                            comment: 'Great produce',
                            status: 'PUBLISHED',
                            createdAt: '2026-01-13T00:00:00.000Z',
                            // Deliberately omits orderId / orderNumber: this
                            // payload violates the internal serializer
                            // contract and must be rejected at runtime.
                        },
                    ],
                    meta: { page: 1, limit: 20, total: 1 },
                } as unknown as Parameters<
                    typeof normalizePaginatedMyReviews
                >[0],
                1,
                20,
            ),
        /orderId|orderNumber|missing|required/i,
        'A review row without order identity must be rejected.',
    );
});

test('the own-reviews normalizer keeps a well formed row intact', () => {
    const page = normalizePaginatedMyReviews(
        {
            data: [
                {
                    id: 'review-1',
                    kind: 'PRODUCT',
                    customerId: 'buyer-1',
                    authorName: 'Ayesha',
                    orderId: 'order-1',
                    orderNumber: 'FARM-1001',
                    farmerId: 'farmer-1',
                    rating: 5,
                    comment: 'Great produce',
                    status: 'PUBLISHED',
                    createdAt: '2026-01-13T00:00:00.000Z',
                },
            ],
            meta: { page: 1, limit: 20, total: 1 },
        },
        1,
        20,
    );

    assert.equal(page.data.length, 1);
    assert.equal(page.data[0].orderNumber, 'FARM-1001');
    assert.equal(page.data[0].orderId, 'order-1');

    // The order number is rendered with `.slice(...)` in the "My Reviews"
    // list, so it must always be a real string — never undefined.
    assert.equal(typeof page.data[0].orderNumber, 'string');
    assert.equal(page.data[0].orderNumber.slice(0, 8), 'FARM-100');
});
