'use client';

import { useCallback, useState } from 'react';
import { Button } from '@heroui/react';
import {
    Ban,
    CheckCircle2,
    PackageCheck,
    Trash2,
    XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
    EmptyState,
    ForbiddenState,
    LoadingSkeleton,
    RetryableError,
    StatusBadge,
} from '@/components/common/feedback';
import { useBffQuery } from '@/hooks/useBffQuery';
import { formatBdtMinor } from '@/lib/api/contracts';
import {
    getAdminListings,
    moderateAdminListing,
} from '@/features/administration/api';
import type {
    ListingModerationAction,
    ListingModerationStatus,
    ModerationListingItem,
} from '@/features/administration/types';
import { ReasonConfirmModal } from './ReasonConfirmModal';

export function ListingModerationClient() {
    const [statusFilter, setStatusFilter] = useState<
        ListingModerationStatus | 'ALL'
    >('PENDING_REVIEW');
    const [pendingAction, setPendingAction] = useState<{
        listing: ModerationListingItem;
        action: ListingModerationAction;
    } | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const fetcher = useCallback(
        (signal: AbortSignal) =>
            getAdminListings({ status: statusFilter }, signal),
        [statusFilter],
    );

    const { data, isLoading, error, errorStatus, refetch } =
        useBffQuery(fetcher);
    const listings = data?.data ?? [];

    const handleModerate = async (reason: string) => {
        if (!pendingAction) return;
        setIsSubmitting(true);
        try {
            await moderateAdminListing(pendingAction.listing.id, {
                action: pendingAction.action,
                reason,
            });
            toast.success(
                `Listing "${pendingAction.listing.cropName}" marked ${pendingAction.action}.`,
            );
            setPendingAction(null);
            refetch();
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : 'Unable to moderate listing.',
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    const actionMeta = (action: ListingModerationAction) => {
        switch (action) {
            case 'APPROVE':
                return {
                    label: 'Approve & Publish',
                    tone: 'accent' as const,
                    description:
                        'Confirm listing meets quality & verification requirements to appear in the public marketplace.',
                };
            case 'REJECT':
                return {
                    label: 'Reject Listing',
                    tone: 'danger' as const,
                    description:
                        'Reject this submission with a reason so the farmer can amend and resubmit.',
                };
            case 'SUSPEND':
                return {
                    label: 'Suspend Listing',
                    tone: 'warning' as const,
                    description:
                        'Temporarily hide this listing from public search while preserving existing order records.',
                };
            case 'REMOVE':
                return {
                    label: 'Remove Listing',
                    tone: 'danger' as const,
                    description:
                        'Soft-remove this listing from sale. Historical orders remain intact.',
                };
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border/60">
                <div>
                    <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
                        Listing Moderation
                    </h1>
                    <p className="text-sm text-muted">
                        Approve, reject, suspend, or soft-remove farmer crop listings before and after publication.
                    </p>
                </div>
            </div>

            {/* Filter */}
            <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-surface p-3 sm:p-4 text-xs">
                <label
                    htmlFor="listing-mod-status"
                    className="font-semibold text-muted"
                >
                    Moderation State:
                </label>
                <select
                    id="listing-mod-status"
                    value={statusFilter}
                    onChange={(e) =>
                        setStatusFilter(
                            e.target.value as ListingModerationStatus | 'ALL',
                        )
                    }
                    className="rounded border border-border bg-background px-2.5 py-1.5 text-foreground focus:border-accent focus:outline-none"
                >
                    <option value="ALL">All States</option>
                    <option value="PENDING_REVIEW">Pending Review</option>
                    <option value="APPROVED">Approved (Published)</option>
                    <option value="REJECTED">Rejected</option>
                    <option value="SUSPENDED">Suspended</option>
                    <option value="REMOVED">Removed</option>
                </select>
            </div>

            {isLoading ? (
                <LoadingSkeleton
                    variant="table"
                    count={4}
                    label="Loading listings for moderation"
                />
            ) : errorStatus === 403 ? (
                <ForbiddenState
                    title="Listing moderation restricted"
                    description="Only authorized administrators can moderate marketplace listings."
                    backHref="/dashboard"
                    backLabel="Return to Dashboard"
                />
            ) : error ? (
                <RetryableError
                    title="Unable to load listings"
                    message={error}
                    onRetry={refetch}
                />
            ) : listings.length === 0 ? (
                <EmptyState
                    title="No listings in this moderation state"
                    description="There are currently no crop listings matching the selected moderation filter."
                    icon={<PackageCheck className="size-6 text-accent" />}
                />
            ) : (
                <div className="space-y-3">
                    {listings.map((listing) => (
                        <article
                            key={listing.id}
                            className="rounded-lg border border-border bg-surface p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                        >
                            <div className="space-y-1.5 min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h2 className="font-display text-base font-bold text-foreground">
                                        {listing.title || listing.cropName}
                                    </h2>
                                    <StatusBadge status={listing.moderationStatus} />
                                    <StatusBadge status={listing.listingType} />
                                </div>
                                <p className="text-xs text-muted">
                                    Farm:{' '}
                                    <span className="font-semibold text-foreground">
                                        {listing.farmName}
                                    </span>{' '}
                                    · Producer: {listing.farmerName}
                                </p>
                                <p className="text-xs text-foreground font-mono">
                                    {formatBdtMinor(listing.priceMinor, false)} /{' '}
                                    {listing.unit} · Available:{' '}
                                    {listing.availableQuantity} {listing.unit}
                                    {listing.expectedHarvestDate
                                        ? ` · Expected Harvest: ${listing.expectedHarvestDate}`
                                        : ''}
                                </p>
                                {listing.moderationReason ? (
                                    <p className="text-xs text-muted italic">
                                        Last moderation reason: {listing.moderationReason}
                                    </p>
                                ) : null}
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                                {listing.moderationStatus !== 'APPROVED' &&
                                listing.moderationStatus !== 'REMOVED' ? (
                                    <Button
                                        size="sm"
                                        variant="primary"
                                        onPress={() =>
                                            setPendingAction({
                                                listing,
                                                action: 'APPROVE',
                                            })
                                        }
                                        className="bg-accent text-accent-foreground hover:bg-accent-hover gap-1.5 font-semibold"
                                    >
                                        <CheckCircle2 className="size-3.5" />
                                        <span>Approve</span>
                                    </Button>
                                ) : null}

                                {listing.moderationStatus === 'PENDING_REVIEW' ? (
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onPress={() =>
                                            setPendingAction({
                                                listing,
                                                action: 'REJECT',
                                            })
                                        }
                                        className="text-danger border-danger/30 hover:bg-danger/10 gap-1.5"
                                    >
                                        <XCircle className="size-3.5" />
                                        <span>Reject</span>
                                    </Button>
                                ) : null}

                                {listing.moderationStatus === 'APPROVED' ? (
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onPress={() =>
                                            setPendingAction({
                                                listing,
                                                action: 'SUSPEND',
                                            })
                                        }
                                        className="text-warning border-warning/40 hover:bg-warning/10 gap-1.5"
                                    >
                                        <Ban className="size-3.5" />
                                        <span>Suspend</span>
                                    </Button>
                                ) : null}

                                {listing.moderationStatus !== 'REMOVED' ? (
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onPress={() =>
                                            setPendingAction({
                                                listing,
                                                action: 'REMOVE',
                                            })
                                        }
                                        className="text-danger border-danger/30 hover:bg-danger/10 gap-1.5"
                                    >
                                        <Trash2 className="size-3.5" />
                                        <span>Remove</span>
                                    </Button>
                                ) : null}
                            </div>
                        </article>
                    ))}
                </div>
            )}

            <ReasonConfirmModal
                isOpen={Boolean(pendingAction)}
                title={
                    pendingAction
                        ? `${actionMeta(pendingAction.action).label}: ${pendingAction.listing.cropName}`
                        : 'Moderate Listing'
                }
                description={
                    pendingAction
                        ? actionMeta(pendingAction.action).description
                        : ''
                }
                confirmLabel={
                    pendingAction
                        ? actionMeta(pendingAction.action).label
                        : 'Confirm'
                }
                tone={
                    pendingAction
                        ? actionMeta(pendingAction.action).tone
                        : 'accent'
                }
                isSubmitting={isSubmitting}
                onClose={() => setPendingAction(null)}
                onConfirm={handleModerate}
            />
        </div>
    );
}
