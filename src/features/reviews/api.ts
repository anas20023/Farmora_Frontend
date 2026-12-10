import { bffRequest } from '@/lib/api/bff-client';
import type { ApiResponse, Paginated } from '@/lib/api/contracts';
import type {
    AdminReviewRecord,
    AdminReviewsQuery,
    DeliveryConfirmationResult,
    MyReviewRecord,
    RatingSummary,
    ReviewDirection,
    ReviewRecord,
    ReviewsCollectionWithSummary,
    SubmitReviewPayload,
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

function computeFallbackSummary(items: ReviewRecord[]): RatingSummary {
    const visible = items.filter((r) => r.status !== 'REMOVED');
    if (visible.length === 0) {
        return { averageRating: null, totalCount: 0 };
    }
    const sum = visible.reduce((acc, r) => acc + r.rating, 0);
    return {
        averageRating: Number((sum / visible.length).toFixed(2)),
        totalCount: visible.length,
    };
}

type RawCollectionEnvelope =
    | Paginated<ReviewRecord>
    | ApiResponse<ReviewRecord[]>
    | ApiResponse<{
          summary?: RatingSummary;
          reviews?: ReviewRecord[] | Paginated<ReviewRecord>;
          items?: ReviewRecord[];
          meta?: { page: number; limit: number; total: number };
      }>
    | {
          summary?: RatingSummary;
          reviews?: ReviewRecord[] | Paginated<ReviewRecord>;
          data?: ReviewRecord[];
          meta?: { page: number; limit: number; total: number };
      }
    | ReviewRecord[];

function normalizeCollectionWithSummary(
    raw: RawCollectionEnvelope,
    page: number,
    limit: number,
): ReviewsCollectionWithSummary {
    if (Array.isArray(raw)) {
        return {
            summary: computeFallbackSummary(raw),
            reviews: raw,
            meta: { page, limit, total: raw.length },
        };
    }

    const root =
        raw &&
        typeof raw === 'object' &&
        'data' in raw &&
        raw.data &&
        !Array.isArray(raw.data) &&
        typeof raw.data === 'object'
            ? raw.data
            : raw;

    if (root && typeof root === 'object') {
        const recordObj = root as {
            summary?: RatingSummary;
            reviews?: ReviewRecord[] | Paginated<ReviewRecord>;
            items?: ReviewRecord[];
            data?: ReviewRecord[];
            meta?: { page: number; limit: number; total: number };
        };

        let items: ReviewRecord[] = [];
        let meta = recordObj.meta;

        if (Array.isArray(recordObj.reviews)) {
            items = recordObj.reviews;
        } else if (
            recordObj.reviews &&
            typeof recordObj.reviews === 'object' &&
            Array.isArray(recordObj.reviews.data)
        ) {
            items = recordObj.reviews.data;
            meta = recordObj.reviews.meta ?? meta;
        } else if (Array.isArray(recordObj.data)) {
            items = recordObj.data;
        } else if (Array.isArray(recordObj.items)) {
            items = recordObj.items;
        }

        return {
            summary: recordObj.summary ?? computeFallbackSummary(items),
            reviews: items,
            meta: meta ?? { page, limit, total: items.length },
        };
    }

    return {
        summary: { averageRating: null, totalCount: 0 },
        reviews: [],
        meta: { page, limit, total: 0 },
    };
}

function normalizePaginatedReviews<T extends ReviewRecord>(
    raw: Paginated<T> | ApiResponse<T[]> | T[],
    page: number,
    limit: number,
): Paginated<T> {
    if (Array.isArray(raw)) {
        return { data: raw, meta: { page, limit, total: raw.length } };
    }
    if (raw && typeof raw === 'object' && 'data' in raw) {
        const list = Array.isArray(raw.data) ? raw.data : [];
        const meta =
            'meta' in raw && raw.meta
                ? raw.meta
                : { page, limit, total: list.length };
        return { data: list, meta };
    }
    return { data: [], meta: { page, limit, total: 0 } };
}

export async function submitOrderFarmerRating(
    orderId: string,
    payload: SubmitReviewPayload,
): Promise<ReviewRecord> {
    const raw = await bffRequest<ApiResponse<ReviewRecord> | ReviewRecord>(
        `/orders/${encodeURIComponent(orderId)}/farmer-rating`,
        {
            method: 'POST',
            body: JSON.stringify(payload),
        },
    );
    return unwrap(raw);
}

export async function submitOrderItemReview(
    orderId: string,
    itemId: string,
    payload: SubmitReviewPayload,
): Promise<ReviewRecord> {
    const raw = await bffRequest<ApiResponse<ReviewRecord> | ReviewRecord>(
        `/orders/${encodeURIComponent(orderId)}/items/${encodeURIComponent(itemId)}/review`,
        {
            method: 'POST',
            body: JSON.stringify(payload),
        },
    );
    return unwrap(raw);
}

/**
 * Two-way item review.
 *
 * `BUYER_TO_FARMER` -> the buyer rates the farmer.
 * `FARMER_TO_BUYER` -> the farmer rates the buyer on their own order item.
 */
export async function submitTwoWayOrderItemReview(
    orderId: string,
    itemId: string,
    payload: SubmitReviewPayload & { direction: ReviewDirection },
): Promise<ReviewRecord> {
    const raw = await bffRequest<ApiResponse<ReviewRecord> | ReviewRecord>(
        `/orders/${encodeURIComponent(orderId)}/items/${encodeURIComponent(itemId)}/reviews`,
        {
            method: 'POST',
            body: JSON.stringify(payload),
        },
    );
    return unwrap(raw);
}

/**
 * Buyer-confirmed delivery receipt. Idempotent on the server: a replay
 * returns the original confirmation with `replayed: true`.
 */
export async function confirmOrderDeliveryReceived(
    orderId: string,
): Promise<DeliveryConfirmationResult> {
    const raw = await bffRequest<
        ApiResponse<DeliveryConfirmationResult> | DeliveryConfirmationResult
    >(`/orders/${encodeURIComponent(orderId)}/delivery/confirm`, {
        method: 'POST',
    });
    return unwrap(raw);
}

/**
 * Approves (publishes) a PENDING review so it becomes publicly readable.
 */
export async function approveAdminReview(
    reviewId: string,
    reason?: string,
): Promise<ReviewRecord> {
    const raw = await bffRequest<ApiResponse<ReviewRecord> | ReviewRecord>(
        `/admin/reviews/${encodeURIComponent(reviewId)}/approve`,
        {
            method: 'POST',
            body: JSON.stringify({
                status: 'PUBLISHED',
                ...(reason ? { reason } : {}),
            }),
        },
    );
    return unwrap(raw);
}

/**
 * Public landing-page testimonials. Only PUBLISHED reviews are returned by
 * the backend; the payload never carries order identity.
 */
export async function getPublicLandingReviews(
    params?: { page?: number; limit?: number },
    signal?: AbortSignal,
): Promise<ReviewsCollectionWithSummary> {
    const page = params?.page ?? 1;
    const limit = params?.limit ?? 6;
    const qs = new URLSearchParams({
        page: String(page),
        limit: String(limit),
    });

    const raw = await bffRequest<RawCollectionEnvelope>(
        `/public/reviews?${qs.toString()}`,
        { method: 'GET', signal },
    );
    return normalizeCollectionWithSummary(raw, page, limit);
}

export async function getMyReviews(
    params?: { page?: number; limit?: number },
    signal?: AbortSignal,
): Promise<Paginated<MyReviewRecord>> {
    const qs = new URLSearchParams();
    const page = params?.page ?? 1;
    const limit = params?.limit ?? 20;
    qs.set('page', String(page));
    qs.set('limit', String(limit));

    const raw = await bffRequest<
        | Paginated<MyReviewRecord>
        | ApiResponse<MyReviewRecord[]>
        | MyReviewRecord[]
    >(`/reviews/me?${qs.toString()}`, { method: 'GET', signal });

    return normalizePaginatedMyReviews(raw, page, limit);
}

/**
 * Normalizes the "my reviews" envelope into the strict contract.
 *
 * The backend internal serializer always returns `orderId` and `orderNumber`
 * for every row, so the normalizer REQUIRES them: a payload that omits them
 * is a contract violation and is reported instead of silently manufacturing an
 * empty string (which previously produced the `undefined.slice(...)` crash in
 * `MyReviewsClient`).
 */
export function normalizePaginatedMyReviews(
    raw:
        | Paginated<MyReviewRecord>
        | ApiResponse<MyReviewRecord[]>
        | MyReviewRecord[],
    page: number,
    limit: number,
): Paginated<MyReviewRecord> {
    const list = Array.isArray(raw)
        ? raw
        : raw && typeof raw === 'object' && 'data' in raw && Array.isArray(raw.data)
          ? raw.data
          : [];

    const meta =
        !Array.isArray(raw) &&
        raw &&
        typeof raw === 'object' &&
        'meta' in raw &&
        raw.meta
            ? raw.meta
            : { page, limit, total: list.length };

    return {
        data: list.map((review) => ({
            ...review,
            orderId: requireOrderField(review, 'orderId'),
            orderNumber: requireOrderField(review, 'orderNumber'),
        })),
        meta,
    };
}

function requireOrderField(
    review: MyReviewRecord,
    field: 'orderId' | 'orderNumber',
): string {
    const value = review[field];
    if (typeof value === 'string' && value.length > 0) {
        return value;
    }
    throw new Error(
        `The review response is missing the required '${field}' field; the list cannot be rendered.`,
    );
}

export async function getListingReviews(
    listingId: string,
    params?: { page?: number; limit?: number },
    signal?: AbortSignal,
): Promise<ReviewsCollectionWithSummary> {
    const page = params?.page ?? 1;
    const limit = params?.limit ?? 10;
    const qs = new URLSearchParams({
        page: String(page),
        limit: String(limit),
    });

    const raw = await bffRequest<RawCollectionEnvelope>(
        `/marketplace/listings/${encodeURIComponent(listingId)}/reviews?${qs.toString()}`,
        { method: 'GET', signal },
    );

    return normalizeCollectionWithSummary(raw, page, limit);
}

export async function getFarmerRatings(
    farmerId: string,
    params?: { page?: number; limit?: number },
    signal?: AbortSignal,
): Promise<ReviewsCollectionWithSummary> {
    const page = params?.page ?? 1;
    const limit = params?.limit ?? 10;
    const qs = new URLSearchParams({
        page: String(page),
        limit: String(limit),
    });

    const raw = await bffRequest<RawCollectionEnvelope>(
        `/farmers/${encodeURIComponent(farmerId)}/ratings?${qs.toString()}`,
        { method: 'GET', signal },
    );

    return normalizeCollectionWithSummary(raw, page, limit);
}

export async function getAdminReviews(
    params?: AdminReviewsQuery,
    signal?: AbortSignal,
): Promise<Paginated<AdminReviewRecord>> {
    const page = params?.page ?? 1;
    const limit = params?.limit ?? 20;
    const qs = new URLSearchParams({
        page: String(page),
        limit: String(limit),
    });
    if (params?.kind && params.kind !== 'ALL') {
        qs.set('kind', params.kind);
    }
    if (params?.status && params.status !== 'ALL') {
        qs.set('status', params.status);
    }

    const raw = await bffRequest<
        | Paginated<AdminReviewRecord>
        | ApiResponse<AdminReviewRecord[]>
        | AdminReviewRecord[]
    >(`/admin/reviews?${qs.toString()}`, { method: 'GET', signal });

    return normalizePaginatedReviews(raw, page, limit);
}

export async function removeAdminReview(
    reviewId: string,
    reason: string,
): Promise<AdminReviewRecord> {
    const raw = await bffRequest<
        ApiResponse<AdminReviewRecord> | AdminReviewRecord
    >(
        `/admin/reviews/${encodeURIComponent(reviewId)}/remove`,
        {
            method: 'POST',
            body: JSON.stringify({ reason }),
        },
    );
    return unwrap(raw);
}
