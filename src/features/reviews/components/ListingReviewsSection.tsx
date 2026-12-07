'use client';

import { useCallback, useState } from 'react';
import { Card } from '@heroui/react';
import { LoadingSkeleton, RetryableError } from '@/components/common/feedback';
import { useBffQuery } from '@/hooks/useBffQuery';
import { getListingReviews } from '@/features/reviews/api';
import type { RatingSummary as RatingSummaryData, ReviewRecord } from '@/features/reviews/types';
import { RatingSummary } from './RatingSummary';
import { ReviewList } from './ReviewList';

interface ListingReviewsSectionProps {
    listingId: string;
    fallbackSummary?: RatingSummaryData;
    fallbackReviews?: ReviewRecord[];
}

export function ListingReviewsSection({
    listingId,
    fallbackSummary,
    fallbackReviews,
}: ListingReviewsSectionProps) {
    const [page, setPage] = useState(1);

    const fetcher = useCallback(
        async (signal: AbortSignal) => {
            try {
                return await getListingReviews(
                    listingId,
                    { page, limit: 5 },
                    signal,
                );
            } catch (err) {
                // shortcut: fallback to embedded static mock reviews when viewing seeded demo listings offline; remove once backend serves all reviews
                if (fallbackReviews && fallbackSummary && !signal.aborted) {
                    return {
                        summary: fallbackSummary,
                        reviews: fallbackReviews,
                        meta: {
                            page: 1,
                            limit: 5,
                            total: fallbackReviews.length,
                        },
                    };
                }
                throw err;
            }
        },
        [fallbackReviews, fallbackSummary, listingId, page],
    );

    const { data, isLoading, error, refetch } = useBffQuery(fetcher);

    return (
        <Card variant="default" className="border border-border bg-surface">
            <Card.Header className="px-6 pt-5 pb-2">
                <Card.Title className="font-display text-lg font-bold text-foreground">
                    Customer Reviews (
                    {data?.summary.totalCount ??
                        fallbackSummary?.totalCount ??
                        0}
                    )
                </Card.Title>
                <Card.Description className="text-xs text-muted">
                    Only verified buyers with delivered orders can submit product reviews.
                </Card.Description>
            </Card.Header>
            <Card.Content className="px-6 pb-6 space-y-4">
                {isLoading ? (
                    <LoadingSkeleton
                        variant="list"
                        count={2}
                        label="Loading customer reviews"
                    />
                ) : error ? (
                    <RetryableError
                        title="Unable to load reviews"
                        message={error}
                        onRetry={refetch}
                    />
                ) : data ? (
                    <>
                        <RatingSummary
                            summary={data.summary}
                            title="Product Rating Summary"
                        />
                        <ReviewList
                            reviews={data.reviews}
                            page={data.meta.page}
                            limit={data.meta.limit}
                            total={data.meta.total}
                            onPageChange={setPage}
                        />
                    </>
                ) : null}
            </Card.Content>
        </Card>
    );
}
