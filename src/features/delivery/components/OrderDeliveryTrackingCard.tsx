'use client';

import { useCallback, useEffect } from 'react';
import { Card } from '@heroui/react';
import { Truck, UserCheck } from 'lucide-react';
import {
    LoadingSkeleton,
    RetryableError,
    StatusBadge,
} from '@/components/common/feedback';
import { useBffQuery } from '@/hooks/useBffQuery';
import { getOrderDelivery } from '@/features/delivery/api';

interface OrderDeliveryTrackingCardProps {
    orderId: string;
    refreshKey?: string;
}

export function OrderDeliveryTrackingCard({
    orderId,
    refreshKey,
}: OrderDeliveryTrackingCardProps) {
    const fetcher = useCallback(
        (signal: AbortSignal) => getOrderDelivery(orderId, signal),
        [orderId],
    );
    const { data: delivery, isLoading, error, refetch } = useBffQuery(fetcher);

    useEffect(() => {
        if (refreshKey) {
            refetch();
        }
    }, [refreshKey, refetch]);

    return (
        <Card variant="default" className="border border-border bg-surface">
            <Card.Header className="px-6 pt-5 pb-2 border-b border-border/60 flex flex-wrap items-center justify-between gap-2">
                <div>
                    <Card.Title className="font-display text-base font-bold text-foreground flex items-center gap-2">
                        <Truck className="size-4 text-accent" />
                        <span>Delivery & Dispatch Tracking</span>
                    </Card.Title>
                    <Card.Description className="text-xs text-muted">
                        Partner assignment and logistics milestones for this order.
                    </Card.Description>
                </div>
                {delivery ? <StatusBadge status={delivery.status} /> : null}
            </Card.Header>

            <Card.Content className="px-6 py-4 text-xs space-y-4">
                {isLoading ? (
                    <LoadingSkeleton
                        variant="list"
                        count={2}
                        label="Loading delivery tracking"
                    />
                ) : error || !delivery ? (
                    <RetryableError
                        title="Unable to load delivery tracking"
                        message={error ?? 'Delivery record unavailable.'}
                        onRetry={refetch}
                    />
                ) : (
                    <>
                        <div className="rounded-lg border border-border/60 bg-surface-secondary/30 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <UserCheck className="size-4 text-accent shrink-0" />
                                <div>
                                    <p className="text-muted">Assigned Partner</p>
                                    <p className="font-semibold text-foreground">
                                        {delivery.partnerName ??
                                            'Awaiting Admin Assignment'}
                                    </p>
                                </div>
                            </div>
                            {delivery.partnerContact ? (
                                <span className="font-mono text-muted">
                                    {delivery.partnerContact}
                                </span>
                            ) : null}
                        </div>

                        {delivery.events && delivery.events.length > 0 ? (
                            <div className="space-y-2">
                                <p className="font-semibold text-muted uppercase tracking-wider text-[11px]">
                                    Delivery Event Timeline
                                </p>
                                <ol className="space-y-2">
                                    {delivery.events.map((ev) => (
                                        <li
                                            key={ev.id}
                                            className="rounded border border-border/60 bg-background p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                                        >
                                            <div className="space-y-0.5">
                                                <div className="flex items-center gap-2">
                                                    <StatusBadge
                                                        status={ev.status}
                                                    />
                                                    {ev.actorName ||
                                                    ev.actorRole ? (
                                                        <span className="font-medium text-foreground">
                                                            {ev.actorName ??
                                                                ev.actorRole}
                                                        </span>
                                                    ) : null}
                                                </div>
                                                {ev.note || ev.reason ? (
                                                    <p className="text-muted">
                                                        {ev.note ?? ev.reason}
                                                    </p>
                                                ) : null}
                                            </div>
                                            <span className="font-mono text-[11px] text-muted shrink-0">
                                                {ev.occurredAt
                                                    .replace('T', ' ')
                                                    .slice(0, 16)}
                                            </span>
                                        </li>
                                    ))}
                                </ol>
                            </div>
                        ) : (
                            <p className="text-muted">
                                No dispatch milestones recorded yet. Deliveries can be dispatched once the farmer marks the order Packed.
                            </p>
                        )}
                    </>
                )}
            </Card.Content>
        </Card>
    );
}
