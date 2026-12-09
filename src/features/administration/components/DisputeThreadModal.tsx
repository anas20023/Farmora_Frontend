'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@heroui/react';
import { Scale, Send, X } from 'lucide-react';
import toast from 'react-hot-toast';
import {
    LoadingSkeleton,
    RetryableError,
    StatusBadge,
} from '@/components/common/feedback';
import { useBffQuery } from '@/hooks/useBffQuery';
import { appendDisputeMessage, getDisputeDetail } from '@/features/administration/api';

interface DisputeThreadModalProps {
    disputeId: string | null;
    viewerRole: 'buyer' | 'farmer' | 'admin';
    onClose: () => void;
}

export function DisputeThreadModal({
    disputeId,
    viewerRole,
    onClose,
}: DisputeThreadModalProps) {
    if (!disputeId) return null;

    return (
        <DisputeThreadModalBody
            key={disputeId}
            disputeId={disputeId}
            viewerRole={viewerRole}
            onClose={onClose}
        />
    );
}

function DisputeThreadModalBody({
    disputeId,
    viewerRole,
    onClose,
}: {
    disputeId: string;
    viewerRole: 'buyer' | 'farmer' | 'admin';
    onClose: () => void;
}) {
    const fetcher = useCallback(
        (signal: AbortSignal) => getDisputeDetail(disputeId, signal),
        [disputeId],
    );
    const { data: dispute, isLoading, error, refetch } = useBffQuery(fetcher);
    const [replyText, setReplyText] = useState('');
    const [sendingReply, setSendingReply] = useState(false);

    const handleSendReply = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!replyText.trim() || sendingReply) return;
        setSendingReply(true);
        try {
            await appendDisputeMessage(disputeId, replyText.trim());
            setReplyText('');
            toast.success('Reply posted to dispute');
            refetch();
        } catch (err: any) {
            toast.error(err?.message || 'Failed to post reply');
        } finally {
            setSendingReply(false);
        }
    };

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [onClose]);

    const orderBasePath =
        viewerRole === 'buyer'
            ? '/dashboard/buyer/orders'
            : viewerRole === 'farmer'
              ? '/dashboard/farmer/orders'
              : '/dashboard/admin/orders';

    return (
        <div
            role="presentation"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) {
                    onClose();
                }
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
        >
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="dispute-thread-title"
                className="max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-lg border border-border bg-surface p-6 text-foreground shadow-xl space-y-4"
            >
                <div className="flex items-start justify-between gap-3 pb-2 border-b border-border/60">
                    <div className="flex items-center gap-2.5">
                        <span className="grid size-9 shrink-0 place-items-center rounded-md bg-accent/15 text-accent">
                            <Scale className="size-4" aria-hidden="true" />
                        </span>
                        <div>
                            <h2
                                id="dispute-thread-title"
                                className="font-display text-lg font-bold text-foreground"
                            >
                                Dispute Thread
                            </h2>
                            <p className="font-mono text-xs text-muted">
                                Case #{disputeId.slice(0, 8)}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close modal"
                        className="rounded p-1 text-muted hover:text-foreground"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                {isLoading ? (
                    <LoadingSkeleton
                        variant="detail"
                        label="Loading dispute record"
                    />
                ) : error || !dispute ? (
                    <RetryableError
                        title="Unable to load dispute thread"
                        message={error ?? 'Dispute record not found.'}
                        onRetry={refetch}
                    />
                ) : (
                    <div className="space-y-4 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                                <StatusBadge status={dispute.status} />
                                <Link
                                    href={`${orderBasePath}/${dispute.orderId}`}
                                    className="font-mono font-semibold text-accent hover:underline"
                                >
                                    Order #{dispute.orderId.slice(0, 8)}
                                </Link>
                            </div>
                            <span className="text-muted">
                                Opened {dispute.createdAt.slice(0, 10)} by{' '}
                                {dispute.openedByName ?? dispute.openedByRole}
                            </span>
                        </div>

                        <div className="rounded-lg border border-border/70 bg-surface-secondary/30 p-3.5 space-y-1.5">
                            <h3 className="font-semibold text-sm text-foreground">
                                {dispute.reason}
                            </h3>
                            <p className="text-foreground/90 leading-relaxed whitespace-pre-line">
                                {dispute.description}
                            </p>
                        </div>

                        {dispute.resolutionReason ? (
                            <div className="rounded-lg border border-success/40 bg-success/10 p-3.5 space-y-1">
                                <div className="font-semibold text-foreground">
                                    Administrative Resolution
                                    {dispute.decision
                                        ? ` (${dispute.decision})`
                                        : ''}
                                </div>
                                <p className="text-foreground/90">
                                    {dispute.resolutionReason}
                                </p>
                            </div>
                        ) : null}

                        {dispute.events && dispute.events.length > 0 ? (
                            <div className="space-y-2">
                                <h4 className="font-semibold uppercase tracking-wider text-muted text-[11px]">
                                    Case Timeline
                                </h4>
                                <ol className="space-y-2">
                                    {dispute.events.map((ev) => (
                                        <li
                                            key={ev.id}
                                            className="rounded border border-border/60 bg-background p-2.5 space-y-1"
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <div className="flex items-center gap-2">
                                                    {ev.status ? (
                                                        <StatusBadge
                                                            status={ev.status}
                                                        />
                                                    ) : null}
                                                    <span className="font-semibold text-foreground">
                                                        {ev.actorName ??
                                                            ev.actorRole ??
                                                            'System'}
                                                    </span>
                                                </div>
                                                <span className="text-muted">
                                                    {ev.createdAt
                                                        .replace('T', ' ')
                                                        .slice(0, 16)}
                                                </span>
                                            </div>
                                            {ev.note ? (
                                                <p className="text-muted">
                                                    {ev.note}
                                                </p>
                                            ) : null}
                                        </li>
                                    ))}
                                </ol>
                            </div>
                        ) : null}

                        {dispute.status !== 'RESOLVED' &&
                        String(dispute.status) !== 'REJECTED' ? (
                            <form
                                onSubmit={handleSendReply}
                                className="flex items-center gap-2 pt-2 border-t border-border/60"
                            >
                                <input
                                    type="text"
                                    value={replyText}
                                    onChange={(e) => setReplyText(e.target.value)}
                                    placeholder="Add a message to this dispute..."
                                    className="flex-1 rounded border border-border bg-background px-3 py-1.5 text-xs text-foreground focus:border-accent focus:outline-none"
                                />
                                <Button
                                    type="submit"
                                    size="sm"
                                    isDisabled={sendingReply || !replyText.trim()}
                                    className="bg-accent text-accent-foreground text-xs font-semibold gap-1"
                                >
                                    <Send className="size-3" />
                                    <span>{sendingReply ? 'Sending...' : 'Reply'}</span>
                                </Button>
                            </form>
                        ) : null}
                    </div>
                )}

                <div className="flex justify-end pt-2 border-t border-border/60">
                    <Button size="sm" variant="outline" onPress={onClose}>
                        Close
                    </Button>
                </div>
            </section>
        </div>
    );
}
