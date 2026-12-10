'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { Button } from '@heroui/react';
import { CheckCircle2, ShieldAlert, Star, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import {
    EmptyState,
    ForbiddenState,
    LoadingSkeleton,
    RetryableError,
    StatusBadge,
} from '@/components/common/feedback';
import { useBffQuery } from '@/hooks/useBffQuery';
import { ReasonConfirmModal } from '@/features/administration';
import { getAdminReviews, approveAdminReview, removeAdminReview } from '@/features/reviews/api';
import { formatReviewKindLabel } from '@/features/reviews/schemas';
import type {
    AdminReviewRecord,
    ReviewKind,
    ReviewStatus,
} from '@/features/reviews/types';

export function ReviewsModerationClient() {
    const [kindFilter, setKindFilter] = useState<ReviewKind | 'ALL'>('ALL');
    const [statusFilter, setStatusFilter] = useState<ReviewStatus | 'ALL'>(
        'PENDING',
    );
    const [page, setPage] = useState(1);
    const [selectedReview, setSelectedReview] =
        useState<AdminReviewRecord | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const fetcher = useCallback(
        (signal: AbortSignal) =>
            getAdminReviews(
                { kind: kindFilter, status: statusFilter, page, limit: 20 },
                signal,
            ),
        [kindFilter, statusFilter, page],
    );

    const { data, isLoading, error, errorStatus, refetch } =
        useBffQuery(fetcher);
    const reviews = data?.data ?? [];
    const meta = data?.meta ?? { page: 1, limit: 20, total: 0 };
    const totalPages = Math.max(1, Math.ceil(meta.total / meta.limit));

    const handleRemoveConfirm = async (reason: string) => {
        if (!selectedReview) return;
        setIsSubmitting(true);
        try {
            await removeAdminReview(selectedReview.id, reason);
            toast.success(
                'Review removed from public display and aggregate recomputed.',
            );
            setSelectedReview(null);
            refetch();
        } catch (err) {
            toast.error(
                err instanceof Error ? err.message : 'Unable to remove review.',
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleApprove = async (review: AdminReviewRecord) => {
        setIsSubmitting(true);
        try {
            await approveAdminReview(review.id);
            toast.success('Review approved and published.');
            setSelectedReview(null);
            refetch();
        } catch (err) {
            toast.error(
                err instanceof Error ? err.message : 'Unable to approve review.',
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="pb-2 border-b border-border/60">
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
                    Review Moderation
                </h1>
                <p className="text-sm text-muted">
                    Approve pending reviews so they become publicly readable, or
                    soft-remove abusive or policy-violating reviews with recorded
                    audit reasons.
                </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 rounded-lg border border-border bg-surface p-3 sm:p-4 text-xs">
                <div className="flex items-center gap-2">
                    <label
                        htmlFor="review-kind-filter"
                        className="font-semibold text-muted"
                    >
                        Kind:
                    </label>
                    <select
                        id="review-kind-filter"
                        value={kindFilter}
                        onChange={(e) => {
                            setKindFilter(e.target.value as ReviewKind | 'ALL');
                            setPage(1);
                        }}
                        className="rounded border border-border bg-background px-2.5 py-1.5 text-foreground focus:border-accent focus:outline-none"
                    >
                        <option value="ALL">All Reviews</option>
                        <option value="PRODUCT">Product Reviews</option>
                        <option value="FARMER">Farmer Ratings</option>
                    </select>
                </div>

                <div className="flex items-center gap-2">
                    <label
                        htmlFor="review-status-filter"
                        className="font-semibold text-muted"
                    >
                        Visibility:
                    </label>
                    <select
                        id="review-status-filter"
                        value={statusFilter}
                        onChange={(e) => {
                            setStatusFilter(
                                e.target.value as ReviewStatus | 'ALL',
                            );
                            setPage(1);
                        }}
                        className="rounded border border-border bg-background px-2.5 py-1.5 text-foreground focus:border-accent focus:outline-none"
                    >
                        <option value="PENDING">Pending</option>
                        <option value="PUBLISHED">Published</option>
                        <option value="HIDDEN">Hidden</option>
                        <option value="REMOVED">Removed</option>
                        <option value="ALL">All Statuses</option>
                    </select>
                </div>
            </div>

            {isLoading ? (
                <LoadingSkeleton
                    variant="list"
                    count={4}
                    label="Loading reviews for moderation"
                />
            ) : errorStatus === 403 ? (
                <ForbiddenState
                    title="Review moderation restricted"
                    description="Only authorized administrators can moderate customer reviews."
                    backHref="/dashboard"
                    backLabel="Return to Dashboard"
                />
            ) : error ? (
                <RetryableError
                    title="Unable to load moderation queue"
                    message={error}
                    onRetry={refetch}
                />
            ) : reviews.length === 0 ? (
                <EmptyState
                    title="No reviews match this filter"
                    description="Try clearing your visibility or kind filters to see other reviews."
                    icon={<ShieldAlert className="size-6 text-accent" />}
                />
            ) : (
                <div className="space-y-3">
                    {reviews.map((rev) => (
                        <article
                            key={rev.id}
                            className="rounded-lg border border-border bg-surface p-5 space-y-3 text-xs"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="rounded bg-accent/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-accent">
                                        {formatReviewKindLabel(rev.kind)}
                                    </span>
                                    <StatusBadge status={rev.status} />
                                    <span className="font-semibold text-foreground">
                                        {rev.authorName || 'Customer'}
                                    </span>
                                    <Link
                                        href={`/dashboard/admin/orders/${rev.orderId}`}
                                        className="font-mono text-accent hover:underline"
                                    >
                                        Order #
                                        {rev.orderNumber?.slice(0, 8) ??
                                            rev.orderId?.slice(0, 8) ??
                                            'unknown'}
                                    </Link>
                                </div>
                                <span className="text-muted">
                                    {rev.createdAt.slice(0, 10)}
                                </span>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-semibold text-sm text-foreground">
                                    {rev.kind === 'PRODUCT'
                                        ? rev.listingTitle ??
                                          rev.cropName ??
                                          `Listing ${
                                              rev.listingId?.slice(0, 8) ?? 'unknown'
                                          }`
                                        : rev.farmerName ??
                                          `Farmer ${
                                              rev.farmerId?.slice(0, 8) ??
                                              rev.reviewerId?.slice(0, 8) ??
                                              'unknown'
                                          }`}
                                </span>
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

                            <p className="text-foreground/90 leading-relaxed whitespace-pre-line">
                                {rev.comment ?? (
                                    <span className="italic text-muted">
                                        No written comment provided.
                                    </span>
                                )}
                            </p>

                            {rev.status === 'REMOVED' && rev.removalReason ? (
                                <div className="rounded bg-danger/10 p-2.5 text-danger">
                                    <strong>Removal Reason: </strong>
                                    {rev.removalReason}
                                </div>
                            ) : null}

                            {rev.status !== 'REMOVED' ? (
                                <div className="flex justify-end gap-2 pt-2 border-t border-border/60">
                                    {rev.status === 'PENDING' ? (
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            isDisabled={isSubmitting}
                                            onPress={() =>
                                                handleApprove(rev)
                                            }
                                            className="text-success border-success/30 hover:bg-success/10 gap-1.5"
                                        >
                                            <CheckCircle2 className="size-3.5" />
                                            <span>Approve &amp; Publish</span>
                                        </Button>
                                    ) : null}
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onPress={() => setSelectedReview(rev)}
                                        className="text-danger border-danger/30 hover:bg-danger/10 gap-1.5"
                                    >
                                        <Trash2 className="size-3.5" />
                                        <span>Remove Review</span>
                                    </Button>
                                </div>
                            ) : null}
                        </article>
                    ))}

                    {totalPages > 1 ? (
                        <div className="flex items-center justify-between pt-2 text-xs">
                            <span className="text-muted">
                                Page {meta.page} of {totalPages}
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

            <ReasonConfirmModal
                isOpen={Boolean(selectedReview)}
                title="Remove Inappropriate Review"
                description={
                    selectedReview
                        ? `Soft-removing this ${formatReviewKindLabel(selectedReview.kind).toLowerCase()} hides it from public display and recalculates aggregate ratings.`
                        : ''
                }
                confirmLabel="Remove Review"
                tone="danger"
                isSubmitting={isSubmitting}
                onClose={() => setSelectedReview(null)}
                onConfirm={handleRemoveConfirm}
            />
        </div>
    );
}
