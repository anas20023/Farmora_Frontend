'use client';

import { useCallback, useEffect } from 'react';
import { Card } from '@heroui/react';
import { BadgePercent, CreditCard, ReceiptText, RotateCcw } from 'lucide-react';
import {
    LoadingSkeleton,
    RetryableError,
    StatusBadge,
} from '@/components/common/feedback';
import { useBffQuery } from '@/hooks/useBffQuery';
import { formatBdtMinor } from '@/lib/api/contracts';
import { getOrderPayment } from '@/features/payments-commission/api';
import { formatBpsPercent } from '@/features/payments-commission/schemas';

interface OrderPaymentReceiptCardProps {
    orderId: string;
    viewerRole: 'buyer' | 'farmer' | 'admin';
    refreshKey?: string;
}

export function OrderPaymentReceiptCard({
    orderId,
    viewerRole,
    refreshKey,
}: OrderPaymentReceiptCardProps) {
    const fetcher = useCallback(
        (signal: AbortSignal) => getOrderPayment(orderId, signal),
        [orderId],
    );
    const { data: payment, isLoading, error, refetch } = useBffQuery(fetcher);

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
                        <ReceiptText className="size-4 text-accent" />
                        <span>Payment Allocation & Receipt</span>
                    </Card.Title>
                    <Card.Description className="text-xs text-muted">
                        Authoritative payment allocation snapshot for this order.
                    </Card.Description>
                </div>
                {payment ? (
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-surface-secondary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-muted">
                            {payment.isSimulated !== false
                                ? 'Academic Simulated Payment'
                                : 'Recorded Settlement'}
                        </span>
                        <StatusBadge status={payment.status} />
                    </div>
                ) : null}
            </Card.Header>

            <Card.Content className="px-6 py-4 text-xs space-y-4">
                {isLoading ? (
                    <LoadingSkeleton
                        variant="list"
                        count={2}
                        label="Loading payment receipt"
                    />
                ) : error || !payment ? (
                    <RetryableError
                        title="Unable to load payment details"
                        message={error ?? 'Payment allocation unavailable.'}
                        onRetry={refetch}
                    />
                ) : (
                    <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-border/60 bg-surface-secondary/30 p-3">
                            <div>
                                <p className="text-muted">Payment Reference</p>
                                <p className="font-mono font-semibold text-foreground">
                                    #{payment.paymentId.slice(0, 12)}
                                </p>
                            </div>
                            <div>
                                <p className="text-muted">Method & Timestamp</p>
                                <p className="font-medium text-foreground inline-flex items-center gap-1">
                                    <CreditCard className="size-3.5 text-accent" />
                                    <span>
                                        {payment.methodLabel ??
                                            'Simulated Checkout'}
                                    </span>
                                    <span className="text-muted">
                                        · {payment.createdAt.slice(0, 10)}
                                    </span>
                                </p>
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <div className="flex justify-between text-muted">
                                <span>Product Subtotal</span>
                                <span className="font-mono text-foreground">
                                    {formatBdtMinor(
                                        payment.productSubtotal.amountMinor,
                                    )}
                                </span>
                            </div>
                            <div className="flex justify-between text-muted">
                                <span>Delivery Charge (No Commission)</span>
                                <span className="font-mono text-foreground">
                                    {formatBdtMinor(
                                        payment.deliveryFee.amountMinor,
                                    )}
                                </span>
                            </div>
                            <div className="flex justify-between pt-2 border-t border-border/60 font-bold text-sm">
                                <span>Total Settled</span>
                                <span className="font-mono text-accent">
                                    {formatBdtMinor(payment.total.amountMinor)}
                                </span>
                            </div>
                        </div>

                        {viewerRole === 'farmer' || viewerRole === 'admin' ? (
                            <div className="rounded-lg border border-border/70 bg-surface-secondary/40 p-3.5 space-y-2">
                                <div className="flex items-center gap-1.5 font-semibold text-foreground">
                                    <BadgePercent className="size-4 text-accent" />
                                    <span>
                                        Commission Breakdown (Snapshot Rate:{' '}
                                        {formatBpsPercent(
                                            payment.commissionRateBps,
                                        )}
                                        )
                                    </span>
                                </div>
                                <div className="flex justify-between text-muted">
                                    <span>Platform Commission</span>
                                    <span className="font-mono text-foreground">
                                        -
                                        {formatBdtMinor(
                                            payment.commissionAmount
                                                .amountMinor,
                                        )}
                                    </span>
                                </div>
                                <div className="flex justify-between font-semibold text-foreground pt-1 border-t border-border/50">
                                    <span>Farmer Net Allocation</span>
                                    <span className="font-mono text-success">
                                        {formatBdtMinor(
                                            payment.farmerAmount.amountMinor,
                                        )}
                                    </span>
                                </div>
                            </div>
                        ) : null}

                        {(payment.refundedAmount &&
                            payment.refundedAmount.amountMinor > 0) ||
                        (payment.refunds && payment.refunds.length > 0) ? (
                            <div className="rounded-lg border border-warning/40 bg-warning/10 p-3.5 space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-1.5 font-semibold text-foreground">
                                        <RotateCcw className="size-3.5 text-warning" />
                                        <span>Refund Activity</span>
                                    </div>
                                    {payment.refundedAmount ? (
                                        <span className="font-mono font-bold text-foreground">
                                            {formatBdtMinor(
                                                payment.refundedAmount
                                                    .amountMinor,
                                            )}
                                        </span>
                                    ) : null}
                                </div>
                                {payment.refunds?.map((refund) => (
                                    <div
                                        key={refund.id}
                                        className="flex flex-wrap items-center justify-between gap-2 border-t border-warning/20 pt-1.5 text-[11px]"
                                    >
                                        <span className="text-muted">
                                            {refund.createdAt.slice(0, 10)}
                                            {refund.reason
                                                ? ` · ${refund.reason}`
                                                : ''}
                                        </span>
                                        <span className="font-mono font-semibold text-foreground">
                                            {formatBdtMinor(
                                                refund.amount.amountMinor,
                                            )}{' '}
                                            ({refund.status})
                                        </span>
                                    </div>
                                ))}
                            </div>
                        ) : null}
                    </>
                )}
            </Card.Content>
        </Card>
    );
}
