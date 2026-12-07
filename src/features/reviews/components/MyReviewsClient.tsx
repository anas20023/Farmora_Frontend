'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { Button } from '@heroui/react';
import { MessageSquareQuote, Star } from 'lucide-react';
import {
    EmptyState,
    ForbiddenState,
    LoadingSkeleton,
    RetryableError,
    StatusBadge,
} from '@/components/common/feedback';
import { useBffQuery } from '@/hooks/useBffQuery';
import { getMyReviews } from '@/features/reviews/api';
import { formatReviewKindLabel } from '@/features/reviews/schemas';

export function MyReviewsClient() {
    const [page, setPage] = useState(1);

    const fetcher = useCallback(
        (signal: AbortSignal) => getMyReviews({ page, limit: 15 }, signal),
        [page],
    );

    const { data, isLoading, error, errorStatus, refetch } =
        useBffQuery(fetcher);
    const reviews = data?.data ?? [];
    const meta = data?.meta ?? { page: 1, limit: 15, total: 0 };
    const totalPages = Math.max(1, Math.ceil(meta.total / meta.limit));

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-2 border-b border-border/60">
                <div>
                    <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
                        My Reviews & Ratings
                    </h1>
                    <p className="text-sm text-muted">
                        Feedback submitted on your delivered farm orders and purchased produce.
                    </p>
                </div>
                <Link
                    href="/dashboard/buyer/orders"
                    className="inline-flex h-9 items-center justify-center rounded-md border border-border bg-surface px-4 text-xs font-semibold text-foreground hover:bg-surface-secondary"
                >
                    Review Delivered Orders
                </Link>
            </div>

            {isLoading ? (
                <LoadingSkeleton
                    variant="list"
                    count={3}
                    label="Loading your reviews"
                />
            ) : errorStatus === 403 ? (
                <ForbiddenState
                    title="Reviews unavailable"
                    description="Only customer accounts can access personal review history."
                    backHref="/dashboard"
                    backLabel="Return to Dashboard"
                />
            ) : error ? (
                <RetryableError
                    title="Unable to load your reviews"
                    message={error}
                    onRetry={refetch}
                />
            ) : reviews.length === 0 ? (
                <EmptyState
                    title="No submitted reviews yet"
                    description="Once an order is marked Delivered, open its order detail page to rate the farmer and each purchased crop."
                    icon={<MessageSquareQuote className="size-6 text-accent" />}
                    action={
                        <Link
                            href="/dashboard/buyer/orders"
                            className="inline-flex h-9 items-center justify-center rounded-md bg-accent px-4 text-xs font-semibold text-accent-foreground hover:bg-accent-hover"
                        >
                            View Orders
                        </Link>
                    }
                />
            ) : (
                <div className="space-y-3">
                    {reviews.map((rev) => (
                        <article
                            key={rev.id}
                            className="rounded-lg border border-border bg-surface p-5 space-y-2.5 text-xs"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="rounded bg-accent/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-accent">
                                        {formatReviewKindLabel(rev.kind)}
                                    </span>
                                    <StatusBadge status={rev.status} />
                                    <span className="font-mono text-muted">
                                        Order #{rev.orderId.slice(0, 8)}
                                    </span>
                                </div>
                                <span className="text-muted">
                                    Submitted {rev.createdAt.slice(0, 10)}
                                </span>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="font-semibold text-sm text-foreground">
                                    {rev.kind === 'PRODUCT'
                                        ? rev.listingTitle ??
                                          rev.cropName ??
                                          'Purchased Produce'
                                        : rev.farmerName ?? 'Verified Farmer'}
                                </div>
                                <div className="flex items-center gap-0.5">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                        <Star
                                            key={star}
                                            className={`size-4 ${
                                                star <= rev.rating
                                                    ? 'fill-amber-500 text-amber-500'
                                                    : 'text-muted/35'
                                            }`}
                                        />
                                    ))}
                                </div>
                            </div>

                            {rev.status === 'REMOVED' ? (
                                <p className="rounded bg-danger/10 p-2.5 text-danger">
                                    Removed by moderation
                                    {rev.removalReason
                                        ? `: ${rev.removalReason}`
                                        : '.'}
                                </p>
                            ) : rev.comment ? (
                                <p className="text-foreground/90 leading-relaxed whitespace-pre-line">
                                    {rev.comment}
                                </p>
                            ) : (
                                <p className="italic text-muted">
                                    Star rating submitted without written comment.
                                </p>
                            )}

                            <div className="flex flex-wrap items-center gap-4 pt-1 text-[11px] font-semibold">
                                <Link
                                    href={`/dashboard/buyer/orders/${rev.orderId}`}
                                    className="text-accent hover:underline"
                                >
                                    View Order Details
                                </Link>
                                {rev.kind === 'PRODUCT' && rev.listingId ? (
                                    <Link
                                        href={`/marketplace/${rev.listingId}`}
                                        className="text-muted hover:text-foreground"
                                    >
                                        View Listing
                                    </Link>
                                ) : (
                                    <Link
                                        href={`/farmers/${rev.farmerId}`}
                                        className="text-muted hover:text-foreground"
                                    >
                                        View Farmer Profile
                                    </Link>
                                )}
                            </div>
                        </article>
                    ))}

                    {totalPages > 1 ? (
                        <div className="flex items-center justify-between pt-2 text-xs">
                            <span className="text-muted">
                                Page {meta.page} of {totalPages} ({meta.total}{' '}
                                total)
                            </span>
                            <div className="flex gap-2">
                                <Button
                                    size="sm"
                                    variant="outline"
                                    isDisabled={page <= 1}
                                    onPress={() =>
                                        setPage((p) => Math.max(1, p - 1))
                                    }
                                >
                                    Previous
                                </Button>
                                <Button
                                    size="sm"
                                    variant="outline"
                                    isDisabled={page >= totalPages}
                                    onPress={() =>
                                        setPage((p) =>
                                            Math.min(totalPages, p + 1),
                                        )
                                    }
                                >
                                    Next
                                </Button>
                            </div>
                        </div>
                    ) : null}
                </div>
            )}
        </div>
    );
}
