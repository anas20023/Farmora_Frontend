export type ReviewKind = 'FARMER' | 'PRODUCT';

export type ReviewStatus = 'VISIBLE' | 'REMOVED';

export type RatingDistribution = Partial<Record<1 | 2 | 3 | 4 | 5, number>>;

export interface RatingSummary {
    averageRating: number | null;
    totalCount: number;
    distribution?: RatingDistribution;
}

export interface ReviewRecord {
    id: string;
    kind: ReviewKind;
    customerId: string;
    authorName: string;
    orderId: string;
    orderItemId?: string | null;
    farmerId: string;
    farmerName?: string | null;
    listingId?: string | null;
    listingTitle?: string | null;
    cropName?: string | null;
    rating: number;
    comment?: string | null;
    status: ReviewStatus;
    removalReason?: string | null;
    createdAt: string;
    updatedAt?: string | null;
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
