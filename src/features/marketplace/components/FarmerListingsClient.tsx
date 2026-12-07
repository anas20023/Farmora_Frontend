'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { Button } from '@heroui/react';
import { Edit3, EyeOff, Plus, Send, Store } from 'lucide-react';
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
    getMyFarmerListings,
    submitFarmerListing,
    unpublishFarmerListing,
} from '@/features/marketplace/api';

export function FarmerListingsClient() {
    const [actingId, setActingId] = useState<string | null>(null);

    const fetcher = useCallback(
        (signal: AbortSignal) => getMyFarmerListings(signal),
        [],
    );
    const { data, isLoading, error, errorStatus, refetch } =
        useBffQuery(fetcher);
    const listings = data ?? [];

    const handleSubmitForApproval = async (id: string) => {
        setActingId(id);
        try {
            await submitFarmerListing(id);
            toast.success('Listing submitted for admin moderation review.');
            refetch();
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : 'Could not submit listing.',
            );
        } finally {
            setActingId(null);
        }
    };

    const handleUnpublish = async (id: string) => {
        setActingId(id);
        try {
            await unpublishFarmerListing(id);
            toast.success('Listing unpublished from public marketplace.');
            refetch();
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : 'Could not unpublish listing.',
            );
        } finally {
            setActingId(null);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border/60">
                <div>
                    <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
                        My Marketplace Listings
                    </h1>
                    <p className="text-sm text-muted">
                        Create harvested or pre-order listings, track moderation status separately from stock availability, and submit for approval.
                    </p>
                </div>

                <Link
                    href="/dashboard/farmer/listings/new"
                    className="inline-flex items-center gap-1.5 rounded bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground hover:bg-accent-hover transition-colors"
                >
                    <Plus className="size-3.5" />
                    <span>Create Listing</span>
                </Link>
            </div>

            {isLoading ? (
                <LoadingSkeleton
                    variant="list"
                    count={3}
                    label="Loading your listings"
                />
            ) : errorStatus === 403 ? (
                <ForbiddenState
                    title="Farmer listings restricted"
                    description="Only enrolled and verified farmer accounts can publish marketplace listings."
                    backHref="/dashboard/farmer"
                    backLabel="Back to Farmer Console"
                />
            ) : error ? (
                <RetryableError
                    title="Unable to load listings"
                    message={error}
                    onRetry={refetch}
                />
            ) : listings.length === 0 ? (
                <EmptyState
                    title="No marketplace listings yet"
                    description="Create a listing from one of your active or harvested crop cycles to start receiving customer orders."
                    icon={<Store className="size-6 text-accent" />}
                    action={
                        <Link
                            href="/dashboard/farmer/listings/new"
                            className="inline-flex items-center gap-1.5 rounded bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground hover:bg-accent-hover transition-colors"
                        >
                            <Plus className="size-3.5" />
                            <span>Create First Listing</span>
                        </Link>
                    }
                />
            ) : (
                <div className="space-y-4">
                    {listings.map((item) => {
                        const canSubmit =
                            item.moderationStatus === 'DRAFT' ||
                            item.moderationStatus === 'REJECTED' ||
                            item.moderationStatus === 'SUSPENDED';
                        const canUnpublish =
                            item.moderationStatus === 'APPROVED';

                        return (
                            <article
                                key={item.id}
                                className="rounded-lg border border-border bg-surface p-5 space-y-3"
                            >
                                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                                    <div className="space-y-1.5">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <h2 className="font-display text-lg font-bold text-foreground">
                                                {item.cropName}
                                                {item.variety
                                                    ? ` · ${item.variety}`
                                                    : ''}
                                            </h2>
                                            <StatusBadge status={item.type} />
                                            <StatusBadge
                                                status={item.moderationStatus}
                                            />
                                            <StatusBadge status={item.availability} />
                                        </div>

                                        <p className="text-xs text-muted">
                                            {item.farmName ?? 'Farm'} · Price:{' '}
                                            <strong className="font-mono text-foreground">
                                                {formatBdtMinor(item.priceMinor, false)} /{' '}
                                                {item.unit}
                                            </strong>
                                            {item.expectedHarvestDate
                                                ? ` · Expected Harvest: ${item.expectedHarvestDate}`
                                                : ''}
                                        </p>

                                        <div className="flex flex-wrap gap-3 text-xs text-muted pt-1">
                                            <span>
                                                Allocated:{' '}
                                                <strong className="text-foreground">
                                                    {item.totalAllocated} {item.unit}
                                                </strong>
                                            </span>
                                            <span>
                                                Reserved:{' '}
                                                <strong className="text-foreground">
                                                    {item.reservedQty} {item.unit}
                                                </strong>
                                            </span>
                                            <span>
                                                Sold:{' '}
                                                <strong className="text-foreground">
                                                    {item.soldQty} {item.unit}
                                                </strong>
                                            </span>
                                            <span>
                                                Available:{' '}
                                                <strong className="text-accent">
                                                    {item.availableQty} {item.unit}
                                                </strong>
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                                        <Link
                                            href={`/dashboard/farmer/listings/${item.id}/edit`}
                                            className="inline-flex items-center gap-1.5 rounded border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-surface-secondary transition-colors"
                                        >
                                            <Edit3 className="size-3.5" />
                                            <span>Edit</span>
                                        </Link>

                                        {canSubmit ? (
                                            <Button
                                                size="sm"
                                                variant="primary"
                                                isDisabled={actingId === item.id}
                                                onPress={() =>
                                                    handleSubmitForApproval(item.id)
                                                }
                                                className="bg-accent text-accent-foreground hover:bg-accent-hover gap-1.5 font-semibold"
                                            >
                                                <Send className="size-3.5" />
                                                <span>Submit for Approval</span>
                                            </Button>
                                        ) : null}

                                        {canUnpublish ? (
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                isDisabled={actingId === item.id}
                                                onPress={() =>
                                                    handleUnpublish(item.id)
                                                }
                                                className="gap-1.5"
                                            >
                                                <EyeOff className="size-3.5" />
                                                <span>Unpublish</span>
                                            </Button>
                                        ) : null}
                                    </div>
                                </div>

                                {(item.moderationStatus === 'REJECTED' ||
                                    item.moderationStatus === 'SUSPENDED') &&
                                item.rejectionReason ? (
                                    <div
                                        role="alert"
                                        className="rounded border border-danger/30 bg-danger/10 p-3 text-xs text-danger"
                                    >
                                        <strong>Moderation notice: </strong>
                                        {item.rejectionReason}
                                    </div>
                                ) : null}
                            </article>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
