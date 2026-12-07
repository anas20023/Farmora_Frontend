import { bffRequest } from '@/lib/api/bff-client';
import type { ApiResponse, Paginated } from '@/lib/api/contracts';
import type {
    AdminReviewsQuery,
    RatingSummary,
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

function normalizePaginatedReviews(
    raw: Paginated<ReviewRecord> | ApiResponse<ReviewRecord[]> | ReviewRecord[],
    page: number,
    limit: number,
): Paginated<ReviewRecord> {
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

export async function getMyReviews(
    params?: { page?: number; limit?: number },
    signal?: AbortSignal,
): Promise<Paginated<ReviewRecord>> {
    const qs = new URLSearchParams();
    const page = params?.page ?? 1;
    const limit = params?.limit ?? 20;
    qs.set('page', String(page));
    qs.set('limit', String(limit));

    const raw = await bffRequest<
        Paginated<ReviewRecord> | ApiResponse<ReviewRecord[]> | ReviewRecord[]
    >(`/reviews/me?${qs.toString()}`, { method: 'GET', signal });

    return normalizePaginatedReviews(raw, page, limit);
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
): Promise<Paginated<ReviewRecord>> {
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
        Paginated<ReviewRecord> | ApiResponse<ReviewRecord[]> | ReviewRecord[]
    >(`/admin/reviews?${qs.toString()}`, { method: 'GET', signal });

    return normalizePaginatedReviews(raw, page, limit);
}

export async function removeAdminReview(
    reviewId: string,
    reason: string,
): Promise<ReviewRecord> {
    const raw = await bffRequest<ApiResponse<ReviewRecord> | ReviewRecord>(
        `/admin/reviews/${encodeURIComponent(reviewId)}/remove`,
        {
            method: 'POST',
            body: JSON.stringify({ reason }),
        },
    );
    return unwrap(raw);
}
