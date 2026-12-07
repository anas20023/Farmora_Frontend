'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { Button } from '@heroui/react';
import { Eye, Scale } from 'lucide-react';
import toast from 'react-hot-toast';
import {
    EmptyState,
    ForbiddenState,
    LoadingSkeleton,
    RetryableError,
    StatusBadge,
} from '@/components/common/feedback';
import { useBffQuery } from '@/hooks/useBffQuery';
import {
    getDisputes,
    resolveAdminDispute,
} from '@/features/administration/api';
import type {
    DisputeRecord,
    DisputeStatus,
} from '@/features/administration/types';
import { DisputeThreadModal } from './DisputeThreadModal';
import { ReasonConfirmModal } from './ReasonConfirmModal';

export function DisputesAdminClient() {
    const [statusFilter, setStatusFilter] = useState<DisputeStatus | 'ALL'>(
        'OPEN',
    );
    const [inspectDisputeId, setInspectDisputeId] = useState<string | null>(
        null,
    );
    const [selectedDispute, setSelectedDispute] = useState<{
        dispute: DisputeRecord;
        decision: 'UPHOLD_CUSTOMER' | 'UPHOLD_FARMER' | 'MUTUAL_SETTLEMENT';
    } | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const fetcher = useCallback(
        (signal: AbortSignal) => getDisputes({ status: statusFilter }, signal),
        [statusFilter],
    );

    const { data, isLoading, error, errorStatus, refetch } =
        useBffQuery(fetcher);
    const disputes = data ?? [];

    const handleResolve = async (reason: string) => {
        if (!selectedDispute) return;
        setIsSubmitting(true);
        try {
            await resolveAdminDispute(selectedDispute.dispute.id, {
                decision: selectedDispute.decision,
                reason,
            });
            toast.success('Dispute marked resolved and logged.');
            setSelectedDispute(null);
            refetch();
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : 'Unable to resolve dispute.',
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="pb-2 border-b border-border/60">
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
                    Dispute Resolution Queue
                </h1>
                <p className="text-sm text-muted">
                    Review customer-farmer order disputes. Financial refunds or cancellations must be executed separately via authorized order workflows.
                </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-surface p-3 sm:p-4 text-xs">
                <label
                    htmlFor="dispute-status-filter"
                    className="font-semibold text-muted"
                >
                    Dispute Status:
                </label>
                <select
                    id="dispute-status-filter"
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
                    label="Loading disputes"
                />
            ) : errorStatus === 403 ? (
                <ForbiddenState
                    title="Dispute oversight restricted"
                    description="Only authorized administrators can resolve platform disputes."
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
                    title="No disputes match this filter"
                    description="There are no open or matching disputes requiring administrative action."
                    icon={<Scale className="size-6 text-accent" />}
                />
            ) : (
                <div className="space-y-3">
                    {disputes.map((dispute) => (
                        <article
                            key={dispute.id}
                            className="rounded-lg border border-border bg-surface p-5 space-y-3"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2">
                                    <Link
                                        href={`/dashboard/admin/orders/${dispute.orderId}`}
                                        className="font-mono text-xs font-bold text-accent hover:underline"
                                    >
                                        Order #{dispute.orderId.slice(0, 8)}
                                    </Link>
                                    <StatusBadge status={dispute.status} />
                                </div>
                                <span className="text-xs text-muted">
                                    Opened {dispute.createdAt.slice(0, 10)} by{' '}
                                    {dispute.openedByName ?? dispute.openedByRole}
                                </span>
                            </div>

                            <div>
                                <h2 className="font-semibold text-sm text-foreground">
                                    {dispute.reason}
                                </h2>
                                <p className="mt-1 text-xs text-muted leading-relaxed">
                                    {dispute.description}
                                </p>
                            </div>

                            {dispute.resolutionReason ? (
                                <div className="rounded bg-surface-secondary/50 p-3 text-xs text-muted">
                                    <strong className="text-foreground">
                                        Resolution ({dispute.decision}):{' '}
                                    </strong>
                                    {dispute.resolutionReason}
                                </div>
                            ) : null}

                            <div className="flex flex-wrap justify-between gap-2 pt-2 border-t border-border/60">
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

                                {dispute.status !== 'RESOLVED' ? (
                                    <div className="flex flex-wrap gap-2">
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onPress={() =>
                                                setSelectedDispute({
                                                    dispute,
                                                    decision: 'UPHOLD_FARMER',
                                                })
                                            }
                                        >
                                            Uphold Farmer
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onPress={() =>
                                                setSelectedDispute({
                                                    dispute,
                                                    decision:
                                                        'MUTUAL_SETTLEMENT',
                                                })
                                            }
                                        >
                                            Mutual Settlement
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="primary"
                                            onPress={() =>
                                                setSelectedDispute({
                                                    dispute,
                                                    decision: 'UPHOLD_CUSTOMER',
                                                })
                                            }
                                            className="bg-accent text-accent-foreground hover:bg-accent-hover"
                                        >
                                            Uphold Customer
                                        </Button>
                                    </div>
                                ) : null}
                            </div>
                        </article>
                    ))}
                </div>
            )}

            <ReasonConfirmModal
                isOpen={Boolean(selectedDispute)}
                title={`Resolve Dispute (${selectedDispute?.decision ?? ''})`}
                description="Record the final dispute decision and justification. Use the order cancellation workflow separately if a refund is warranted."
                confirmLabel="Confirm Resolution"
                tone="accent"
                isSubmitting={isSubmitting}
                onClose={() => setSelectedDispute(null)}
                onConfirm={handleResolve}
            />

            <DisputeThreadModal
                disputeId={inspectDisputeId}
                viewerRole="admin"
                onClose={() => setInspectDisputeId(null)}
            />
        </div>
    );
}
