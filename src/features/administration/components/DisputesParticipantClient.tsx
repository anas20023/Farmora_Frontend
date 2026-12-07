'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { Button } from '@heroui/react';
import { Eye, Scale } from 'lucide-react';
import {
    EmptyState,
    ForbiddenState,
    LoadingSkeleton,
    RetryableError,
    StatusBadge,
} from '@/components/common/feedback';
import { useBffQuery } from '@/hooks/useBffQuery';
import { getDisputes } from '@/features/administration/api';
import type { DisputeStatus } from '@/features/administration/types';
import { DisputeThreadModal } from './DisputeThreadModal';

interface DisputesParticipantClientProps {
    viewerRole: 'buyer' | 'farmer';
}

export function DisputesParticipantClient({
    viewerRole,
}: DisputesParticipantClientProps) {
    const [statusFilter, setStatusFilter] = useState<DisputeStatus | 'ALL'>(
        'ALL',
    );
    const [inspectDisputeId, setInspectDisputeId] = useState<string | null>(
        null,
    );

    const fetcher = useCallback(
        (signal: AbortSignal) => getDisputes({ status: statusFilter }, signal),
        [statusFilter],
    );

    const { data, isLoading, error, errorStatus, refetch } =
        useBffQuery(fetcher);
    const disputes = data ?? [];

    const ordersHref =
        viewerRole === 'buyer'
            ? '/dashboard/buyer/orders'
            : '/dashboard/farmer/orders';

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-2 border-b border-border/60">
                <div>
                    <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
                        Order Disputes
                    </h1>
                    <p className="text-sm text-muted">
                        Track open mediation requests or inspect administrative resolutions across your orders.
                    </p>
                </div>
                <Link
                    href={ordersHref}
                    className="inline-flex h-9 items-center justify-center rounded-md border border-border bg-surface px-4 text-xs font-semibold text-foreground hover:bg-surface-secondary"
                >
                    Open Dispute From an Order
                </Link>
            </div>

            <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-surface p-3 sm:p-4 text-xs">
                <label
                    htmlFor="participant-dispute-filter"
                    className="font-semibold text-muted"
                >
                    Dispute Status:
                </label>
                <select
                    id="participant-dispute-filter"
                    value={statusFilter}
                    onChange={(e) =>
                        setStatusFilter(e.target.value as DisputeStatus | 'ALL')
                    }
                    className="rounded border border-border bg-background px-2.5 py-1.5 text-foreground focus:border-accent focus:outline-none"
                >
                    <option value="ALL">All Disputes</option>
                    <option value="OPEN">Open</option>
                    <option value="IN_REVIEW">In Review</option>
                    <option value="RESOLVED">Resolved</option>
                </select>
            </div>

            {isLoading ? (
                <LoadingSkeleton
                    variant="list"
                    count={3}
                    label="Loading your order disputes"
                />
            ) : errorStatus === 403 ? (
                <ForbiddenState
                    title="Disputes unavailable"
                    description="You do not have permission to view order disputes."
                    backHref="/dashboard"
                    backLabel="Return to Dashboard"
                />
            ) : error ? (
                <RetryableError
                    title="Unable to load disputes"
                    message={error}
                    onRetry={refetch}
                />
            ) : disputes.length === 0 ? (
                <EmptyState
                    title="No disputes found"
                    description="All orders in this filter are clear of disputes. Need help with an order? Open a dispute directly from its order detail page."
                    icon={<Scale className="size-6 text-accent" />}
                    action={
                        <Link
                            href={ordersHref}
                            className="inline-flex h-9 items-center justify-center rounded-md bg-accent px-4 text-xs font-semibold text-accent-foreground hover:bg-accent-hover"
                        >
                            View Orders
                        </Link>
                    }
                />
            ) : (
                <div className="space-y-3">
                    {disputes.map((dispute) => (
                        <article
                            key={dispute.id}
                            className="rounded-lg border border-border bg-surface p-5 space-y-3 text-xs"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2">
                                    <Link
                                        href={`${ordersHref}/${dispute.orderId}`}
                                        className="font-mono font-bold text-accent hover:underline"
                                    >
                                        Order #{dispute.orderId.slice(0, 8)}
                                    </Link>
                                    <StatusBadge status={dispute.status} />
                                </div>
                                <span className="text-muted">
                                    Opened {dispute.createdAt.slice(0, 10)} by{' '}
                                    {dispute.openedByName ??
                                        dispute.openedByRole}
                                </span>
                            </div>

                            <div>
                                <h2 className="font-semibold text-sm text-foreground">
                                    {dispute.reason}
                                </h2>
                                <p className="mt-1 text-muted leading-relaxed">
                                    {dispute.description}
                                </p>
                            </div>

                            {dispute.resolutionReason ? (
                                <div className="rounded bg-surface-secondary/50 p-3 text-muted">
                                    <strong className="text-foreground">
                                        Resolution ({dispute.decision}):{' '}
                                    </strong>
                                    {dispute.resolutionReason}
                                </div>
                            ) : null}

                            <div className="flex justify-end pt-2 border-t border-border/60">
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onPress={() =>
                                        setInspectDisputeId(dispute.id)
                                    }
                                    className="gap-1.5"
                                >
                                    <Eye className="size-3.5" />
                                    <span>Inspect Thread</span>
                                </Button>
                            </div>
                        </article>
                    ))}
                </div>
            )}

            <DisputeThreadModal
                disputeId={inspectDisputeId}
                viewerRole={viewerRole}
                onClose={() => setInspectDisputeId(null)}
            />
        </div>
    );
}
