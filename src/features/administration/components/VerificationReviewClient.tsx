'use client';

import { useCallback, useState } from 'react';
import { Button } from '@heroui/react';
import { CheckCircle2, MapPin, ShieldCheck, XCircle } from 'lucide-react';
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
    getAdminVerifications,
    resolveAdminVerification,
} from '@/features/administration/api';
import type {
    VerificationRequestItem,
    VerificationReviewStatus,
    VerificationTargetType,
} from '@/features/administration/types';
import { ReasonConfirmModal } from './ReasonConfirmModal';

export function VerificationReviewClient() {
    const [typeFilter, setTypeFilter] = useState<VerificationTargetType | 'ALL'>(
        'ALL',
    );
    const [statusFilter, setStatusFilter] = useState<
        VerificationReviewStatus | 'ALL'
    >('PENDING');
    const [pendingAction, setPendingAction] = useState<{
        item: VerificationRequestItem;
        approve: boolean;
    } | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const fetcher = useCallback(
        (signal: AbortSignal) =>
            getAdminVerifications(
                { type: typeFilter, status: statusFilter },
                signal,
            ),
        [typeFilter, statusFilter],
    );

    const { data, isLoading, error, errorStatus, refetch } =
        useBffQuery(fetcher);
    const items = data ?? [];

    const handleResolve = async (reason: string) => {
        if (!pendingAction) return;
        setIsSubmitting(true);
        try {
            await resolveAdminVerification(pendingAction.item.id, {
                approve: pendingAction.approve,
                reason,
                targetType: pendingAction.item.targetType,
            });
            toast.success(
                `${pendingAction.item.targetType} verification ${pendingAction.approve ? 'approved' : 'rejected'}.`,
            );
            setPendingAction(null);
            refetch();
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : 'Unable to resolve verification request.',
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border/60">
                <div>
                    <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
                        Farmer & Farm Verifications
                    </h1>
                    <p className="text-sm text-muted">
                        Review farmer and farm verification submissions before public marketplace publication.
                    </p>
                </div>
            </div>

            {/* Filter Bar */}
            <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-surface p-3 sm:p-4 text-xs">
                <div className="flex items-center gap-2">
                    <label
                        htmlFor="verification-type-filter"
                        className="font-semibold text-muted"
                    >
                        Target Type:
                    </label>
                    <select
                        id="verification-type-filter"
                        value={typeFilter}
                        onChange={(e) =>
                            setTypeFilter(
                                e.target.value as VerificationTargetType | 'ALL',
                            )
                        }
                        className="rounded border border-border bg-background px-2.5 py-1.5 text-foreground focus:border-accent focus:outline-none"
                    >
                        <option value="ALL">All (Farmers & Farms)</option>
                        <option value="FARMER">Farmer Profiles</option>
                        <option value="FARM">Registered Farms</option>
                    </select>
                </div>

                <div className="flex items-center gap-2">
                    <label
                        htmlFor="verification-status-filter"
                        className="font-semibold text-muted"
                    >
                        Status:
                    </label>
                    <select
                        id="verification-status-filter"
                        value={statusFilter}
                        onChange={(e) =>
                            setStatusFilter(
                                e.target.value as VerificationReviewStatus | 'ALL',
                            )
                        }
                        className="rounded border border-border bg-background px-2.5 py-1.5 text-foreground focus:border-accent focus:outline-none"
                    >
                        <option value="ALL">All Statuses</option>
                        <option value="PENDING">Pending Review</option>
                        <option value="APPROVED">Approved</option>
                        <option value="REJECTED">Rejected</option>
                    </select>
                </div>
            </div>

            {isLoading ? (
                <LoadingSkeleton
                    variant="table"
                    count={4}
                    label="Loading verification requests"
                />
            ) : errorStatus === 403 ? (
                <ForbiddenState
                    title="Administrator access required"
                    description="Only authorized administrators can review farmer or farm verification requests."
                    backHref="/dashboard"
                    backLabel="Return to Dashboard"
                />
            ) : error ? (
                <RetryableError
                    title="Unable to load verification queue"
                    message={error}
                    onRetry={refetch}
                />
            ) : items.length === 0 ? (
                <EmptyState
                    title="No verification requests match this filter"
                    description="All pending farmer and farm verification requests have been processed."
                    icon={<ShieldCheck className="size-6 text-accent" />}
                />
            ) : (
                <div className="space-y-3">
                    {items.map((item) => (
                        <article
                            key={`${item.targetType}-${item.id}`}
                            className="rounded-lg border border-border bg-surface p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                        >
                            <div className="space-y-1.5 min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="rounded bg-accent/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-accent">
                                        {item.targetType}
                                    </span>
                                    <h2 className="font-display text-base font-bold text-foreground">
                                        {item.targetName}
                                    </h2>
                                    <StatusBadge status={item.status} />
                                </div>
                                <p className="text-xs text-muted">
                                    Farmer:{' '}
                                    <span className="font-semibold text-foreground">
                                        {item.farmerName}
                                    </span>{' '}
                                    · Submitted {item.submittedAt.slice(0, 10)}
                                </p>
                                {item.location ? (
                                    <p className="inline-flex items-center gap-1 text-xs text-muted">
                                        <MapPin className="size-3.5 text-accent" />
                                        {item.location}
                                    </p>
                                ) : null}
                                {item.evidenceSummary ? (
                                    <p className="text-xs text-muted">
                                        Evidence: {item.evidenceSummary}
                                    </p>
                                ) : null}
                                {item.reason ? (
                                    <p className="text-xs text-muted italic">
                                        Review note: {item.reason}
                                    </p>
                                ) : null}
                            </div>

                            {item.status === 'PENDING' ? (
                                <div className="flex items-center gap-2 shrink-0">
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onPress={() =>
                                            setPendingAction({
                                                item,
                                                approve: false,
                                            })
                                        }
                                        className="text-danger border-danger/30 hover:bg-danger/10 gap-1.5"
                                    >
                                        <XCircle className="size-3.5" />
                                        <span>Reject</span>
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="primary"
                                        onPress={() =>
                                            setPendingAction({
                                                item,
                                                approve: true,
                                            })
                                        }
                                        className="bg-accent text-accent-foreground hover:bg-accent-hover gap-1.5 font-semibold"
                                    >
                                        <CheckCircle2 className="size-3.5" />
                                        <span>Approve</span>
                                    </Button>
                                </div>
                            ) : null}
                        </article>
                    ))}
                </div>
            )}

            <ReasonConfirmModal
                isOpen={Boolean(pendingAction)}
                title={
                    pendingAction?.approve
                        ? `Approve ${pendingAction.item.targetType.toLowerCase()} verification`
                        : `Reject ${pendingAction?.item.targetType.toLowerCase()} verification`
                }
                description={
                    pendingAction?.approve
                        ? `Confirm approval for "${pendingAction.item.targetName}". This enables eligible marketplace publishing.`
                        : `Provide a clear reason for rejecting "${pendingAction?.item.targetName}" so the producer can correct and reapply.`
                }
                confirmLabel={
                    pendingAction?.approve ? 'Approve Verification' : 'Reject Verification'
                }
                tone={pendingAction?.approve ? 'accent' : 'danger'}
                isSubmitting={isSubmitting}
                onClose={() => setPendingAction(null)}
                onConfirm={handleResolve}
            />
        </div>
    );
}
