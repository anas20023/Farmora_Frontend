'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Button, Card } from '@heroui/react';
import {
    AlertTriangle,
    ArrowRight,
    CheckCircle2,
    Clock3,
    RefreshCw,
    ShieldCheck,
    XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
    ForbiddenState,
    LoadingSkeleton,
    RetryableError,
    StatusBadge,
} from '@/components/common/feedback';
import { useBffQuery } from '@/hooks/useBffQuery';
import { formatBdtMinor } from '@/lib/api/contracts';
import {
    cancelCheckoutSession,
    getCheckoutSession,
    simulateCheckoutPayment,
} from '@/features/cart-checkout/api';
import {
    createIdempotencyKey,
    formatRemainingHoldTime,
} from '@/features/cart-checkout/schemas';
import type { PaymentOutcome } from '@/features/cart-checkout/types';

interface CheckoutSessionClientProps {
    checkoutId: string;
}

export function CheckoutSessionClient({
    checkoutId,
}: CheckoutSessionClientProps) {
    const fetcher = useCallback(
        (signal: AbortSignal) => getCheckoutSession(checkoutId, signal),
        [checkoutId],
    );
    const { data: session, isLoading, error, errorStatus, refetch } =
        useBffQuery(fetcher);

    const [nowMs, setNowMs] = useState(() => Date.now());
    const [isPaying, setIsPaying] = useState(false);
    const [isCancelling, setIsCancelling] = useState(false);

    // Keep one idempotency key per payment attempt outcome so network retries are replay-safe
    const successIdemKeyRef = useRef<string>(createIdempotencyKey());
    const failIdemKeyRef = useRef<string>(createIdempotencyKey());

    useEffect(() => {
        if (!session || session.state !== 'PENDING_PAYMENT') return;
        const intervalId = window.setInterval(() => {
            setNowMs(Date.now());
        }, 1000);
        return () => window.clearInterval(intervalId);
    }, [session]);

    const handleSimulatePayment = async (outcome: PaymentOutcome) => {
        setIsPaying(true);
        const idemKey =
            outcome === 'SUCCESS'
                ? successIdemKeyRef.current
                : failIdemKeyRef.current;

        try {
            const result = await simulateCheckoutPayment(
                checkoutId,
                outcome,
                idemKey,
            );
            if (result.outcome === 'SUCCESS') {
                toast.success('Simulated payment succeeded and orders were created!');
            } else {
                toast.error(
                    result.message ?? 'Simulated payment failed; inventory hold released.',
                );
            }
            refetch();
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? `${err.message} Refreshing checkout session status…`
                    : 'Payment request interrupted. Refreshing session status…',
            );
            refetch();
        } finally {
            setIsPaying(false);
        }
    };

    const handleCancelHold = async () => {
        setIsCancelling(true);
        try {
            await cancelCheckoutSession(checkoutId);
            toast.success('Checkout reservation cancelled and stock hold released.');
            refetch();
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : 'Unable to cancel checkout reservation.',
            );
        } finally {
            setIsCancelling(false);
        }
    };

    if (isLoading) {
        return <LoadingSkeleton variant="detail" label="Loading checkout session" />;
    }

    if (errorStatus === 403) {
        return (
            <ForbiddenState
                title="Checkout session restricted"
                description="You can only view and pay for your own checkout reservations."
                backHref="/dashboard/buyer/orders"
                backLabel="View My Orders"
            />
        );
    }

    if (error || !session) {
        return (
            <RetryableError
                title="Unable to load checkout session"
                message={error ?? 'Checkout session not found.'}
                onRetry={refetch}
            />
        );
    }

    const isPending = session.state === 'PENDING_PAYMENT';
    const isCompleted = session.state === 'COMPLETED';
    const countdown = formatRemainingHoldTime(session.expiresAt, nowMs);

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border/60">
                <div>
                    <div className="flex flex-wrap items-center gap-2">
                        <h1 className="font-display text-2xl font-bold text-foreground">
                            Checkout Session
                        </h1>
                        <StatusBadge status={session.paymentStatus} />
                    </div>
                    <p className="text-xs text-muted mt-1 font-mono">
                        ID: {session.checkoutId}
                    </p>
                </div>

                <Button
                    size="sm"
                    variant="outline"
                    onPress={refetch}
                    className="gap-1.5 self-start sm:self-center"
                >
                    <RefreshCw className="size-3.5" />
                    <span>Refresh Status</span>
                </Button>
            </div>

            {isPending ? (
                <div
                    role="status"
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-warning/40 bg-warning/10 p-4 text-xs"
                >
                    <div className="flex items-center gap-2 text-foreground">
                        <Clock3 className="size-4 text-warning shrink-0" />
                        <span>
                            Stock reserved for your checkout. Complete simulated payment before the 15-minute hold expires.
                        </span>
                    </div>
                    <span className="font-mono text-sm font-bold text-foreground">
                        Hold expires in {countdown}
                    </span>
                </div>
            ) : null}

            {/* Completed Orders Banner */}
            {isCompleted && session.orders.length > 0 ? (
                <Card variant="default" className="border border-success/40 bg-surface">
                    <Card.Header className="px-6 pt-5 pb-2">
                        <Card.Title className="font-display text-lg font-bold text-foreground flex items-center gap-2">
                            <CheckCircle2 className="size-5 text-success" />
                            <span>Orders Confirmed ({session.orders.length})</span>
                        </Card.Title>
                        <Card.Description className="text-xs text-muted">
                            Your simulated payment was settled and split by farmer into individual trackable orders.
                        </Card.Description>
                    </Card.Header>
                    <Card.Content className="px-6 pb-5 space-y-2">
                        {session.orders.map((ord) => (
                            <div
                                key={ord.id}
                                className="flex flex-wrap items-center justify-between gap-3 rounded border border-border bg-surface-secondary/40 p-3 text-xs"
                            >
                                <div>
                                    <span className="font-mono font-bold text-foreground">
                                        Order #{ord.id.slice(0, 8)}
                                    </span>
                                    {ord.farmerName ? (
                                        <span className="text-muted ml-2">
                                            · {ord.farmerName}
                                        </span>
                                    ) : null}
                                </div>
                                <div className="flex items-center gap-3">
                                    <span className="font-mono font-bold text-accent">
                                        {formatBdtMinor(ord.total.amountMinor)}
                                    </span>
                                    <Link
                                        href={`/dashboard/buyer/orders/${ord.id}`}
                                        className="inline-flex items-center gap-1 rounded bg-accent px-3 py-1 font-semibold text-accent-foreground hover:bg-accent-hover"
                                    >
                                        <span>Track Order</span>
                                        <ArrowRight className="size-3" />
                                    </Link>
                                </div>
                            </div>
                        ))}
                    </Card.Content>
                </Card>
            ) : null}

            {session.state === 'FAILED' ||
            session.state === 'EXPIRED' ||
            session.state === 'CANCELLED' ? (
                <div
                    role="alert"
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-danger/30 bg-danger/10 p-4 text-xs text-foreground"
                >
                    <div className="flex items-start gap-2">
                        <AlertTriangle className="size-4 text-danger shrink-0 mt-0.5" />
                        <span>
                            This checkout session is <strong>{session.state}</strong>. Any unpaid inventory reservation has been released. Start a new checkout from your cart if you wish to retry.
                        </span>
                    </div>
                    <Link
                        href="/dashboard/buyer/cart"
                        className="rounded bg-accent px-3 py-1.5 font-semibold text-accent-foreground hover:bg-accent-hover shrink-0"
                    >
                        Return to Cart
                    </Link>
                </div>
            ) : null}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Summary & Address */}
                <div className="lg:col-span-7 space-y-4">
                    <Card variant="default" className="border border-border bg-surface">
                        <Card.Header className="px-6 pt-5 pb-2 border-b border-border/60">
                            <Card.Title className="font-display text-base font-bold text-foreground">
                                Delivery Snapshot & Totals
                            </Card.Title>
                        </Card.Header>
                        <Card.Content className="px-6 py-4 space-y-4 text-xs">
                            <div className="rounded border border-border/60 bg-surface-secondary/40 p-3 space-y-1">
                                <p className="font-semibold text-foreground">
                                    {session.addressSnapshot.recipient} ·{' '}
                                    {session.addressSnapshot.phone}
                                </p>
                                <p className="text-muted">
                                    {session.addressSnapshot.line1}
                                    {session.addressSnapshot.line2
                                        ? `, ${session.addressSnapshot.line2}`
                                        : ''}
                                    , {session.addressSnapshot.city},{' '}
                                    {session.addressSnapshot.district}{' '}
                                    {session.addressSnapshot.postalCode}
                                </p>
                            </div>

                            <div className="space-y-1.5">
                                <div className="flex justify-between text-muted">
                                    <span>Products Subtotal</span>
                                    <span className="font-mono text-foreground">
                                        {formatBdtMinor(
                                            session.productSubtotal.amountMinor,
                                        )}
                                    </span>
                                </div>
                                <div className="flex justify-between text-muted">
                                    <span>Delivery Fee</span>
                                    <span className="font-mono text-foreground">
                                        {formatBdtMinor(
                                            session.deliveryFee.amountMinor,
                                        )}
                                    </span>
                                </div>
                                <div className="flex justify-between pt-2 border-t border-border text-sm font-bold">
                                    <span>Total Amount</span>
                                    <span className="font-mono text-accent">
                                        {formatBdtMinor(
                                            session.finalTotal.amountMinor,
                                        )}
                                    </span>
                                </div>
                            </div>
                        </Card.Content>
                    </Card>
                </div>

                {/* Simulated Payment Controls */}
                <div className="lg:col-span-5">
                    {isPending ? (
                        <Card
                            variant="default"
                            className="border border-border bg-surface"
                        >
                            <Card.Header className="px-6 pt-5 pb-2">
                                <Card.Title className="font-display text-base font-bold text-foreground flex items-center gap-2">
                                    <ShieldCheck className="size-4 text-accent" />
                                    <span>Simulated Payment (Prototype)</span>
                                </Card.Title>
                                <Card.Description className="text-xs text-muted">
                                    Academic prototype payment simulator. Do not enter real card or mobile-wallet credentials.
                                </Card.Description>
                            </Card.Header>
                            <Card.Content className="px-6 py-4 space-y-3">
                                <Button
                                    variant="primary"
                                    size="md"
                                    isDisabled={isPaying || isCancelling}
                                    onPress={() =>
                                        handleSimulatePayment('SUCCESS')
                                    }
                                    className="w-full bg-accent text-accent-foreground hover:bg-accent-hover font-semibold gap-2"
                                >
                                    <CheckCircle2 className="size-4" />
                                    <span>
                                        {isPaying
                                            ? 'Processing…'
                                            : `Simulate Payment Success (${formatBdtMinor(session.finalTotal.amountMinor)})`}
                                    </span>
                                </Button>

                                <Button
                                    variant="outline"
                                    size="sm"
                                    isDisabled={isPaying || isCancelling}
                                    onPress={() =>
                                        handleSimulatePayment('FAIL')
                                    }
                                    className="w-full text-danger border-danger/30 hover:bg-danger/10 gap-2"
                                >
                                    <XCircle className="size-4" />
                                    <span>Simulate Payment Failure</span>
                                </Button>

                                <div className="pt-2 border-t border-border/60">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        isDisabled={isPaying || isCancelling}
                                        onPress={handleCancelHold}
                                        className="w-full text-muted"
                                    >
                                        {isCancelling
                                            ? 'Releasing Hold…'
                                            : 'Cancel Reservation Hold'}
                                    </Button>
                                </div>
                            </Card.Content>
                        </Card>
                    ) : null}
                </div>
            </div>
        </div>
    );
}
