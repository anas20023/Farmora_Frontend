'use client';

import { CheckCircle2, Circle, History, XCircle } from 'lucide-react';
import { StatusBadge } from '@/components/common/feedback';
import type { OrderStatus } from '@/lib/api/contracts';
import {
    SRS_ORDER_STAGES,
    getOrderStageIndex,
} from '@/features/orders-fulfillment/schemas';
import type { OrderStatusEventItem } from '@/features/orders-fulfillment/types';

interface OrderStatusTimelineProps {
    currentStatus: OrderStatus;
    history: OrderStatusEventItem[];
}

export function OrderStatusTimeline({
    currentStatus,
    history,
}: OrderStatusTimelineProps) {
    const isTerminalRejected =
        currentStatus === 'REJECTED' || currentStatus === 'CANCELLED';
    const activeIndex = getOrderStageIndex(currentStatus);

    return (
        <div className="space-y-5">
            <div className="rounded-lg border border-border bg-surface p-4 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <h2 className="font-display text-base font-bold text-foreground">
                        Order Lifecycle
                    </h2>
                    <StatusBadge status={currentStatus} />
                </div>

                {isTerminalRejected ? (
                    <div
                        role="status"
                        className="flex items-center gap-2.5 rounded-md border border-danger/30 bg-danger/10 p-4 text-xs text-danger"
                    >
                        <XCircle className="size-4 shrink-0" />
                        <span>
                            This order reached terminal status:{' '}
                            <strong>{currentStatus}</strong>. Audit history and refund status are preserved below.
                        </span>
                    </div>
                ) : (
                    <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5">
                        {SRS_ORDER_STAGES.map((stage, index) => {
                            const isCompleted = index < activeIndex;
                            const isCurrent = index === activeIndex;
                            return (
                                <li
                                    key={stage.key}
                                    aria-current={isCurrent ? 'step' : undefined}
                                    className={`rounded-md border p-3 ${
                                        isCurrent
                                            ? 'border-accent bg-accent/10'
                                            : isCompleted
                                              ? 'border-success/40 bg-success/5'
                                              : 'border-border bg-surface-secondary/30'
                                    }`}
                                >
                                    <div className="flex items-center justify-between">
                                        <span className="font-mono text-[10px] text-muted">
                                            0{index + 1}
                                        </span>
                                        {isCompleted || isCurrent ? (
                                            <CheckCircle2
                                                className={`size-3.5 ${
                                                    isCurrent
                                                        ? 'text-accent'
                                                        : 'text-success'
                                                }`}
                                            />
                                        ) : (
                                            <Circle className="size-3.5 text-muted/40" />
                                        )}
                                    </div>
                                    <p
                                        className={`mt-1.5 text-xs font-semibold ${
                                            isCurrent
                                                ? 'text-accent'
                                                : isCompleted
                                                  ? 'text-foreground'
                                                  : 'text-muted'
                                        }`}
                                    >
                                        {stage.label}
                                    </p>
                                </li>
                            );
                        })}
                    </ol>
                )}
            </div>

            {/* Append-only Event Audit History */}
            <div className="rounded-lg border border-border bg-surface p-4 sm:p-6 space-y-3">
                <h3 className="font-display text-sm font-bold text-foreground flex items-center gap-2">
                    <History className="size-4 text-accent" />
                    <span>Order Status Events</span>
                </h3>
                {history.length === 0 ? (
                    <p className="text-xs text-muted">No recorded events yet.</p>
                ) : (
                    <ol className="space-y-2 text-xs">
                        {history.map((event) => (
                            <li
                                key={event.id}
                                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded border border-border/60 bg-surface-secondary/30 p-3"
                            >
                                <div className="space-y-0.5">
                                    <div className="flex items-center gap-2">
                                        <StatusBadge status={event.status} />
                                        {event.actorRole ? (
                                            <span className="text-[11px] text-muted">
                                                by {event.actorRole}
                                            </span>
                                        ) : null}
                                    </div>
                                    {event.reason ? (
                                        <p className="text-muted">{event.reason}</p>
                                    ) : null}
                                </div>
                                <span className="font-mono text-[11px] text-muted whitespace-nowrap">
                                    {event.occurredAt.replace('T', ' ').slice(0, 19)}
                                </span>
                            </li>
                        ))}
                    </ol>
                )}
            </div>
        </div>
    );
}
