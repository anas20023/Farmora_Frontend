export type ReviewKind = 'FARMER' | 'PRODUCT';

/**
 * Review moderation status.
 *
 * Mirrors the backend `review_status` enum exactly: PENDING → PUBLISHED /
 * HIDDEN / REMOVED.
 *
 * `PENDING` is the initial state of every newly submitted review: it awaits
 * administrator moderation and must never be rendered publicly. There is
 * deliberately no `VISIBLE` value — the published state is called PUBLISHED,
 * and a frontend-only alias would silently return an empty moderation queue.
 */
export type ReviewStatus = 'PENDING' | 'PUBLISHED' | 'HIDDEN' | 'REMOVED';

/** Direction of a two-way review. */
export type ReviewDirection = 'BUYER_TO_FARMER' | 'FARMER_TO_BUYER';

export type RatingDistribution = Partial<Record<1 | 2 | 3 | 4 | 5, number>>;

export interface RatingSummary {
    averageRating: number | null;
    totalCount: number;
    distribution?: RatingDistribution;
}

/**
 * A publicly readable review.
 *
 * This mirrors the backend's PUBLIC serializer, which deliberately omits the
 * owning order identity and the moderation state. A public payload therefore
 * has no `orderId` / `orderNumber`, and exposing them here would let the
 * public marketplace surface leak order references.
 *
 * Use {@link MyReviewRecord} for the authenticated "my reviews" list, where
 * the backend's internal serializer does return the order identity.
 */
export interface ReviewRecord {
    id: string;
    /**
     * Whether the review rates a farmer or a product.
     *
     * The backend review serializers do not emit this per-row field: the
     * farmer-ratings endpoint exposes the farmer identity on the collection
     * envelope instead. It is therefore optional here and defaulted by the
     * callers that need to label a row.
     */
    kind?: ReviewKind;
    /**
     * The reviewed party.
     *
     * NOT returned by the backend review serializers — the public and
     * internal projections expose only the display name (`authorName`).
     * Declaring it required here forced the UI to fabricate a value and
     * crash on `farmerId.slice(...)` when the API omitted it.
     */
    customerId?: string;
    authorName: string;
    /** Human readable order reference. Present only on internal records. */
    orderNumber?: string;
    /** The owning order. Present only on internal records. */
    orderId?: string;
    orderItemId?: string | null;
    /** The reviewed farmer. Not returned by the backend review serializers. */
    farmerId?: string;
    farmerName?: string | null;
    listingId?: string | null;
    listingTitle?: string | null;
    cropName?: string | null;
    rating: number;
    title?: string | null;
    comment?: string | null;
    status?: ReviewStatus;
    direction?: ReviewDirection;
    reviewerId?: string;
    removalReason?: string | null;
    createdAt: string;
    updatedAt?: string | null;
}

/**
 * The "my reviews" response contract.
 *
 * `orderId` and `orderNumber` are required strings: the backend internal
 * serializer (not the public one) always returns them. Keeping them required
 * here is what prevents the "My Reviews" list from rendering `undefined` and
 * crashing on `.slice(...)`.
 */
export interface MyReviewRecord extends ReviewRecord {
    orderId: string;
    orderNumber: string;
    status: ReviewStatus;
}

/**
 * A review as returned by the administrator moderation queue.
 *
 * The admin endpoint uses the backend's INTERNAL serializer, so it carries
 * the owning order identity and the moderation state that the public
 * serializer deliberately withholds.
 */
export interface AdminReviewRecord extends ReviewRecord {
    orderId: string;
    orderNumber: string;
    status: ReviewStatus;
    direction: ReviewDirection;
    reviewerId: string;
    removalReason?: string | null;
}

/**
 * Response of the buyer delivery-confirmation endpoint.
 *
 * `replayed` is `true` when the delivery was ALREADY confirmed, which makes
 * the call idempotent (no error, no double-apply).
 */
export interface DeliveryConfirmationResult {
    replayed: boolean;
    orderId: string;
    orderNumber: string;
    deliveryId: string;
    confirmedAt: string;
    confirmedById: string;
}

export interface SubmitReviewPayload {
    rating: number;
    comment?: string;
}

export interface ReviewsCollectionWithSummary {
    summary: RatingSummary;
    reviews: ReviewRecord[];
    meta: {
        page: number;
        limit: number;
        total: number;
    };
}

export interface AdminReviewsQuery {
    kind?: ReviewKind | 'ALL';
    status?: ReviewStatus | 'ALL';
    page?: number;
    limit?: number;
}
