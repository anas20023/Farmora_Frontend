import 'server-only';

import type {
    RatingSummary,
    ReviewRecord,
    ReviewsCollectionWithSummary,
} from '@/features/reviews/types';

function resolveApiBase(): string {
    const raw = (
        process.env.BACKEND_API_URL ??
        process.env.NEXT_PUBLIC_API_BASE_URL ??
        'http://localhost:5000/api/v1'
    )
        .trim()
        .replace(/\/+$/, '');
    try {
        const parsed = new URL(raw);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
            throw new Error('Invalid backend API protocol');
        }
        const normalized = parsed.toString().replace(/\/+$/, '');
        return normalized.endsWith('/api/v1')
            ? normalized
            : `${normalized}/api/v1`;
    } catch {
        return 'http://localhost:5000/api/v1';
    }
}

function normalizeSummary(value: unknown): RatingSummary {
    const raw =
        value && typeof value === 'object'
            ? (value as Record<string, unknown>)
            : {};
    const average = Number(raw.averageRating ?? raw.average ?? 0);
    const total = Number(raw.totalCount ?? raw.total ?? 0);

    return {
        averageRating: Number.isFinite(average) && average > 0 ? average : null,
        totalCount: Number.isFinite(total) ? total : 0,
    };
}

/**
 * Maps a public review row from the backend's PUBLIC serializer.
 *
 * The public serializer deliberately omits the owning order identity, so
 * `orderId` / `orderNumber` are never populated here and must never be
 * rendered on a public surface.
 */
function normalizePublicReview(value: unknown): ReviewRecord | null {
    if (!value || typeof value !== 'object') return null;
    const raw = value as Record<string, unknown>;
    const id = typeof raw.id === 'string' ? raw.id : null;
    const rating = Number(raw.rating);
    if (!id || !Number.isFinite(rating)) return null;

    return {
        id,
        kind: raw.kind === 'FARMER' ? 'FARMER' : 'PRODUCT',
        customerId:
            typeof raw.customerId === 'string' ? raw.customerId : '',
        authorName:
            typeof raw.authorName === 'string' ? raw.authorName : 'Customer',
        orderItemId:
            typeof raw.orderItemId === 'string' ? raw.orderItemId : null,
        farmerId: typeof raw.farmerId === 'string' ? raw.farmerId : '',
        listingId: typeof raw.listingId === 'string' ? raw.listingId : null,
        listingTitle:
            typeof raw.listingTitle === 'string' ? raw.listingTitle : null,
        rating,
        title: typeof raw.title === 'string' ? raw.title : null,
        comment: typeof raw.comment === 'string' ? raw.comment : null,
        createdAt:
            typeof raw.createdAt === 'string'
                ? raw.createdAt
                : new Date(0).toISOString(),
    };
}

/**
 * Server-side data provider for the landing-page published reviews section.
 *
 * Reads the backend's PUBLIC reviews endpoint, which returns only PUBLISHED
 * reviews. If the backend is unreachable the section renders nothing rather
 * than fabricating testimonials, so an unapproved review can never reach the
 * public page.
 */
export async function getLandingReviewsData(
    limit = 6,
): Promise<ReviewsCollectionWithSummary> {
    const empty: ReviewsCollectionWithSummary = {
        summary: { averageRating: null, totalCount: 0 },
        reviews: [],
        meta: { page: 1, limit, total: 0 },
    };

    try {
        const url = `${resolveApiBase()}/public/reviews?page=1&limit=${limit}`;
        const response = await fetch(url, {
            headers: { Accept: 'application/json' },
            next: { revalidate: 300, tags: ['public-landing-reviews'] },
        });

        if (!response.ok) {
            return empty;
        }

        const payload: unknown = await response.json();
        const envelope =
            payload && typeof payload === 'object'
                ? (payload as Record<string, unknown>)
                : {};
        const data =
            envelope.data && typeof envelope.data === 'object'
                ? (envelope.data as Record<string, unknown>)
                : envelope;

        const rawReviews = Array.isArray(data.reviews)
            ? data.reviews
            : Array.isArray(data.items)
              ? data.items
              : Array.isArray(data)
                ? data
                : [];

        const reviews = rawReviews
            .map(normalizePublicReview)
            .filter((r): r is ReviewRecord => r !== null);

        const meta =
            data.meta && typeof data.meta === 'object'
                ? (data.meta as Record<string, unknown>)
                : {};

        return {
            summary: normalizeSummary(data.summary),
            reviews,
            meta: {
                page: Number(meta.page ?? 1) || 1,
                limit: Number(meta.limit ?? limit) || limit,
                total: Number(meta.total ?? reviews.length) || reviews.length,
            },
        };
    } catch {
        // The landing page must still render when the backend is down.
        return empty;
    }
}
