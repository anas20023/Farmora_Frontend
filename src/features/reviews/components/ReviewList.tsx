'use client';

import { Button } from '@heroui/react';
import { ChevronLeft, ChevronRight, Star } from 'lucide-react';
import { EmptyState, StatusBadge } from '@/components/common/feedback';
import { formatReviewKindLabel } from '@/features/reviews/schemas';
import type { ReviewRecord } from '@/features/reviews/types';

interface ReviewListProps {
    reviews: ReviewRecord[];
    page: number;
    limit: number;
    total: number;
    onPageChange?: (nextPage: number) => void;
    showKind?: boolean;
    showStatus?: boolean;
    emptyTitle?: string;
    emptyDescription?: string;
}

export function ReviewList({
    reviews,
    page,
    limit,
    total,
    onPageChange,
    showKind = false,
    showStatus = false,
    emptyTitle = 'No reviews yet',
    emptyDescription = 'Verified reviews will appear here after orders are delivered.',
}: ReviewListProps) {
    if (reviews.length === 0) {
        return <EmptyState title={emptyTitle} description={emptyDescription} />;
    }

    const totalPages = Math.max(1, Math.ceil(total / Math.max(1, limit)));

    return (
        <div className="space-y-4">
            <div className="space-y-3 text-xs">
                {reviews.map((rev) => (
                    <article
                        key={rev.id}
                        className="rounded-lg border border-border/70 bg-surface-secondary/30 p-3.5 space-y-2"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-foreground">
                                    {rev.authorName || 'Verified Buyer'}
                                </span>
                                {showKind ? (
                                    <span className="rounded bg-accent/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-accent">
                                        {formatReviewKindLabel(rev.kind)}
                                    </span>
                                ) : null}
                                {showStatus ? (
                                    <StatusBadge status={rev.status} />
                                ) : null}
                            </div>
                            <span className="text-muted">
                                {rev.createdAt.slice(0, 10)}
                            </span>
                        </div>

                        <div
                            className="flex items-center gap-0.5"
                            aria-label={`${rev.rating} out of 5 stars`}
                        >
                            {[1, 2, 3, 4, 5].map((star) => (
                                <Star
                                    key={star}
                                    className={`size-3.5 ${
                                        star <= rev.rating
                                            ? 'fill-amber-500 text-amber-500'
                                            : 'text-muted/35'
                                    }`}
                                    aria-hidden="true"
                                />
                            ))}
                        </div>

                        {rev.status === 'REMOVED' ? (
                            <p className="italic text-danger/90">
                                This review was removed by moderation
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
                                No written comment provided.
                            </p>
                        )}
                    </article>
                ))}
            </div>

            {onPageChange && totalPages > 1 ? (
                <div className="flex items-center justify-between pt-2 border-t border-border/60 text-xs">
                    <span className="text-muted">
                        Page {page} of {totalPages}
                    </span>
                    <div className="flex items-center gap-2">
                        <Button
                            size="sm"
                            variant="outline"
                            isDisabled={page <= 1}
                            onPress={() => onPageChange(Math.max(1, page - 1))}
                            className="gap-1"
                        >
                            <ChevronLeft className="size-3.5" />
                            <span>Prev</span>
                        </Button>
                        <Button
                            size="sm"
                            variant="outline"
                            isDisabled={page >= totalPages}
                            onPress={() =>
                                onPageChange(Math.min(totalPages, page + 1))
                            }
                            className="gap-1"
                        >
                            <span>Next</span>
                            <ChevronRight className="size-3.5" />
                        </Button>
                    </div>
                </div>
            ) : null}
        </div>
    );
}
