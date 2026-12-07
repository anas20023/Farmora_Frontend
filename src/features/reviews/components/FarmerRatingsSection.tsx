'use client';

import { useCallback, useState } from 'react';
import { Card } from '@heroui/react';
import { LoadingSkeleton, RetryableError } from '@/components/common/feedback';
import { useBffQuery } from '@/hooks/useBffQuery';
import { getFarmerRatings } from '@/features/reviews/api';
import { RatingSummary } from './RatingSummary';
import { ReviewList } from './ReviewList';

interface FarmerRatingsSectionProps {
    farmerId: string;
}

export function FarmerRatingsSection({ farmerId }: FarmerRatingsSectionProps) {
    const [page, setPage] = useState(1);

    const fetcher = useCallback(
        (signal: AbortSignal) =>
            getFarmerRatings(farmerId, { page, limit: 5 }, signal),
        [farmerId, page],
    );

    const { data, isLoading, error, refetch } = useBffQuery(fetcher);

    return (
        <Card variant="default" className="border border-border bg-surface">
            <Card.Header className="px-6 pt-5 pb-2">
                <Card.Title className="font-display text-lg font-bold text-foreground">
                    Verified Producer Ratings
                </Card.Title>
                <Card.Description className="text-xs text-muted">
                    Aggregated ratings from customers with completed deliveries from this producer.
                </Card.Description>
            </Card.Header>
            <Card.Content className="px-6 pb-6 space-y-4">
                {isLoading ? (
                    <LoadingSkeleton
                        variant="list"
                        count={2}
                        label="Loading farmer ratings"
                    />
                ) : error ? (
                    <RetryableError
                        title="Unable to load producer ratings"
                        message={error}
                        onRetry={refetch}
                    />
                ) : data ? (
                    <>
                        <RatingSummary
                            summary={data.summary}
                            title="Farmer Rating Aggregate"
                        />
                        <ReviewList
                            reviews={data.reviews}
                            page={data.meta.page}
                            limit={data.meta.limit}
                            total={data.meta.total}
                            onPageChange={setPage}
                            emptyTitle="No verified ratings yet"
                            emptyDescription="Customer ratings appear once orders from this producer reach Delivered."
                        />
                    </>
                ) : null}
            </Card.Content>
        </Card>
    );
}
