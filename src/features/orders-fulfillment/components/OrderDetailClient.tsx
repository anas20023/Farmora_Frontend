'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button, Card } from '@heroui/react';
import {
    AlertTriangle,
    ArrowLeft,
    CheckCircle2,
    MapPin,
    MessageSquarePlus,
    PackageCheck,
    Scale,
    Star,
    Truck,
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
import { formatBdtMinor, type OrderStatus } from '@/lib/api/contracts';
import {
    OpenDisputeModal,
    ReasonConfirmModal,
    updateAdminDeliveryStatus,
} from '@/features/administration';
import {
    ReviewForm,
    confirmOrderDeliveryReceived,
    submitOrderFarmerRating,
    submitOrderItemReview,
    submitTwoWayOrderItemReview,
    type SubmitReviewPayload,
} from '@/features/reviews';
import {
    acceptOrder,
    getOrderDelivery,
    getOrderDetail,
    getOrderPaymentBreakdown,
    rejectOrder,
    requestOrderCancellation,
    resolveOrderCancellation,
    updateOrderStatus,
    type OrderDeliveryResult,
    type OrderPaymentResult,
} from '@/features/orders-fulfillment/api';
import { filterActionsByRole } from '@/features/orders-fulfillment/actions';
import { OrderStatusTimeline } from './OrderStatusTimeline';

interface OrderDetailClientProps {
    orderId: string;
    viewerRole: 'buyer' | 'farmer' | 'admin';
}

export function OrderDetailClient({
    orderId,
    viewerRole,
}: OrderDetailClientProps) {
    const fetcher = useCallback(
        (signal: AbortSignal) => getOrderDetail(orderId, signal),
        [orderId],
    );
    const { data: order, isLoading, error, errorStatus, refetch, setData } =
        useBffQuery(fetcher);

    const [isBusy, setIsBusy] = useState(false);
    const [activeItemReviewId, setActiveItemReviewId] = useState<string | null>(
        null,
    );
    const [activeBuyerReviewId, setActiveBuyerReviewId] = useState<string | null>(
        null,
    );
    const [isDisputeModalOpen, setIsDisputeModalOpen] = useState(false);
    const [deliveryInfo, setDeliveryInfo] =
        useState<OrderDeliveryResult | null>(null);
    const [paymentInfo, setPaymentInfo] = useState<OrderPaymentResult | null>(
        null,
    );

    useEffect(() => {
        const controller = new AbortController();
        getOrderDelivery(orderId, controller.signal)
            .then((d) => setDeliveryInfo(d))
            .catch(() => {});
        getOrderPaymentBreakdown(orderId, controller.signal)
            .then((p) => setPaymentInfo(p))
            .catch(() => {});
        return () => controller.abort();
    }, [orderId]);
    const [reasonModal, setReasonModal] = useState<
        | { kind: 'reject' }
        | { kind: 'cancel' }
        | { kind: 'resolve_cancel'; approve: boolean; requestId: string }
        | null
    >(null);

    const backHref =
        viewerRole === 'buyer'
            ? '/dashboard/buyer/orders'
            : viewerRole === 'farmer'
              ? '/dashboard/farmer/orders'
              : '/dashboard/admin/orders';

    const handleAccept = async () => {
        if (!order || isBusy) return;
        setIsBusy(true);
        try {
            await acceptOrder(order.id);
            // Refetch the authoritative detail so audit history is preserved.
            const refreshed = await getOrderDetail(order.id);
            setData(refreshed);
            toast.success('Order accepted and confirmed.');
        } catch (err) {
            toast.error(
                err instanceof Error ? err.message : 'Unable to accept order.',
            );
        } finally {
            setIsBusy(false);
        }
    };

    const handleStatusStep = async (targetStatus: OrderStatus) => {
        if (!order || isBusy) return;
        setIsBusy(true);
        try {
            await updateOrderStatus(order.id, targetStatus);
            const refreshed = await getOrderDetail(order.id);
            setData(refreshed);
            toast.success(`Order status updated to ${targetStatus}.`);
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : 'Unable to update order status.',
            );
        } finally {
            setIsBusy(false);
        }
    };

    /**
     * DISPATCH / MARK_DELIVERED are fulfilled by the guarded admin delivery
     * endpoints, never by the generic order-status endpoint.
     */
    const handleDeliveryFulfillment = async (
        kind: 'dispatch' | 'markDelivered',
    ) => {
        if (!order || isBusy) return;
        setIsBusy(true);
        try {
            const delivery = await getOrderDelivery(order.id);
            const deliveryId = delivery.delivery?.id;
            if (!deliveryId) {
                throw new Error(
                    'No delivery record exists for this order yet. Assign a delivery partner first.',
                );
            }
            const targetStatus =
                kind === 'dispatch' ? 'DISPATCHED' : 'DELIVERED';
            await updateAdminDeliveryStatus(deliveryId, { targetStatus });
            const refreshed = await getOrderDetail(order.id);
            setData(refreshed);
            toast.success(
                kind === 'dispatch'
                    ? 'Delivery dispatched.'
                    : 'Delivery completed.',
            );
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : 'Unable to complete the delivery transition.',
            );
        } finally {
            setIsBusy(false);
        }
    };

    const handleReasonConfirm = async (reason: string) => {
        if (!order || !reasonModal) return;
        setIsBusy(true);
        try {
            if (reasonModal.kind === 'reject') {
                const updated = await rejectOrder(order.id, reason);
                setData(updated);
                toast.success('Order rejected and payment refund triggered.');
            } else if (reasonModal.kind === 'cancel') {
                // The backend returns a compact cancellation-request result,
                // not an order DTO — refetch the authoritative detail instead.
                const result = await requestOrderCancellation(order.id, reason);
                toast.success(
                    `Cancellation request submitted for admin review (request ${result.requestId}).`,
                );
                refetch();
            } else {
                const result = await resolveOrderCancellation(
                    order.id,
                    reasonModal.requestId,
                    reasonModal.approve,
                    reason,
                );
                toast.success(
                    result.decision === 'APPROVED'
                        ? 'Cancellation approved; stock released and refund issued.'
                        : 'Cancellation request rejected.',
                );
                refetch();
            }
            setReasonModal(null);
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : 'Could not process order action.',
            );
        } finally {
            setIsBusy(false);
        }
    };

    const handleFarmerRatingSubmit = async (payload: SubmitReviewPayload) => {
        if (!order) return;
        setIsBusy(true);
        try {
            await submitOrderFarmerRating(order.id, payload);
            toast.success('Thank you! Farmer rating submitted.');
            refetch();
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : 'Unable to submit farmer rating.',
            );
        } finally {
            setIsBusy(false);
        }
    };

    const handleItemReviewSubmit = async (
        itemId: string,
        payload: SubmitReviewPayload,
    ) => {
        if (!order) return;
        setIsBusy(true);
        try {
            await submitOrderItemReview(order.id, itemId, payload);
            toast.success('Thank you! Product review submitted.');
            setActiveItemReviewId(null);
            refetch();
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : 'Unable to submit product review.',
            );
        } finally {
            setIsBusy(false);
        }
    };

    /**
     * Buyer-confirmed delivery receipt.
     *
     * The button is only rendered when the SERVER says the current viewer may
     * confirm (`order.canConfirmDelivery`), it is disabled while the request
     * is in flight, and the authoritative order detail is refetched afterwards
     * so the UI reflects the persisted state.
     */
    const handleConfirmDelivery = async () => {
        if (!order || isBusy) return;
        setIsBusy(true);
        try {
            const result = await confirmOrderDeliveryReceived(order.id);
            const refreshed = await getOrderDetail(order.id);
            setData(refreshed);
            toast.success(
                result.replayed
                    ? 'Delivery was already confirmed for this order.'
                    : 'Delivery confirmed. Reviews are now unlocked.',
            );
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : 'Unable to confirm the delivery receipt.',
            );
        } finally {
            setIsBusy(false);
        }
    };

    /**
     * Farmer -> buyer review (the two-way direction).
     */
    const handleBuyerReviewSubmit = async (
        itemId: string,
        payload: SubmitReviewPayload,
    ) => {
        if (!order) return;
        setIsBusy(true);
        try {
            await submitTwoWayOrderItemReview(order.id, itemId, {
                ...payload,
                direction: 'FARMER_TO_BUYER',
            });
            toast.success('Thank you! Buyer review submitted.');
            setActiveBuyerReviewId(null);
            refetch();
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : 'Unable to submit the buyer review.',
            );
        } finally {
            setIsBusy(false);
        }
    };

    if (isLoading) {
        return <LoadingSkeleton variant="detail" label="Loading order details" />;
    }

    if (errorStatus === 403) {
        return (
            <ForbiddenState
                title="Order access restricted"
                description="Only the customer, assigned farmer, or an administrator can view this order."
                backHref={backHref}
                backLabel="Back to Orders"
            />
        );
    }

    if (error || !order) {
        return (
            <RetryableError
                title="Unable to load order"
                message={error ?? 'Order not found.'}
                onRetry={refetch}
            />
        );
    }

    // Server-authorized actions, narrowed to what this viewer role may execute.
    const actions = new Set(
        filterActionsByRole(order.allowedActions ?? [], viewerRole),
    );

    return (
        <div className="space-y-6">
            <div>
                <Link
                    href={backHref}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-foreground mb-2"
                >
                    <ArrowLeft className="size-3.5" />
                    <span>Back to Orders</span>
                </Link>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <div className="flex flex-wrap items-center gap-2">
                            <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground font-mono">
                                Order #{order.id.slice(0, 8)}
                            </h1>
                            <StatusBadge status={order.status} />
                            <StatusBadge
                                status={order.paymentStatus}
                                label={`Payment: ${order.paymentStatus}`}
                            />
                            <StatusBadge
                                status={order.deliveryStatus}
                                label={`Delivery: ${order.deliveryStatus}`}
                            />
                        </div>
                        <p className="mt-1 text-xs text-muted">
                            Placed: {order.createdAt.replace('T', ' ').slice(0, 19)}
                            {order.farmerName ? ` · Farmer: ${order.farmerName}` : ''}
                            {order.customerName
                                ? ` · Customer: ${order.customerName}`
                                : ''}
                        </p>
                    </div>

                    {/* Server-Authorized Action Controls */}
                    <div className="flex flex-wrap items-center gap-2">
                        {actions.has('ACCEPT') ? (
                            <Button
                                size="sm"
                                variant="primary"
                                isDisabled={isBusy}
                                onPress={handleAccept}
                                className="bg-accent text-accent-foreground hover:bg-accent-hover gap-1.5 font-semibold"
                            >
                                <CheckCircle2 className="size-3.5" />
                                <span>Accept Order</span>
                            </Button>
                        ) : null}

                        {actions.has('REJECT') ? (
                            <Button
                                size="sm"
                                variant="outline"
                                isDisabled={isBusy}
                                onPress={() => setReasonModal({ kind: 'reject' })}
                                className="text-danger border-danger/30 hover:bg-danger/10 gap-1.5"
                            >
                                <XCircle className="size-3.5" />
                                <span>Reject Order</span>
                            </Button>
                        ) : null}

                        {actions.has('MARK_PROCESSING') ? (
                            <Button
                                size="sm"
                                variant="primary"
                                isDisabled={isBusy}
                                onPress={() => handleStatusStep('PROCESSING')}
                                className="bg-accent text-accent-foreground hover:bg-accent-hover"
                            >
                                Start Processing
                            </Button>
                        ) : null}

                        {actions.has('MARK_HARVESTED') ? (
                            <Button
                                size="sm"
                                variant="primary"
                                isDisabled={isBusy}
                                onPress={() => handleStatusStep('HARVESTED')}
                                className="bg-accent text-accent-foreground hover:bg-accent-hover"
                            >
                                Mark Harvested
                            </Button>
                        ) : null}

                        {actions.has('DISPATCH') ? (
                            <Button
                                size="sm"
                                variant="primary"
                                isDisabled={isBusy}
                                onPress={() => handleDeliveryFulfillment('dispatch')}
                                className="bg-accent text-accent-foreground hover:bg-accent-hover gap-1.5"
                            >
                                <Truck className="size-3.5" />
                                <span>Dispatch Delivery</span>
                            </Button>
                        ) : null}

                        {actions.has('MARK_DELIVERED') ? (
                            <Button
                                size="sm"
                                variant="primary"
                                isDisabled={isBusy}
                                onPress={() =>
                                    handleDeliveryFulfillment('markDelivered')
                                }
                                className="bg-success text-white hover:opacity-90 gap-1.5"
                            >
                                <CheckCircle2 className="size-3.5" />
                                <span>Mark Delivered</span>
                            </Button>
                        ) : null}

                        {actions.has('REQUEST_CANCELLATION') ? (
                            <Button
                                size="sm"
                                variant="outline"
                                isDisabled={isBusy}
                                onPress={() => setReasonModal({ kind: 'cancel' })}
                                className="text-danger border-danger/30 hover:bg-danger/10"
                            >
                                Request Cancellation
                            </Button>
                        ) : null}

                        {/*
                            Buyer delivery receipt. The visibility is decided by
                            the SERVER (`order.canConfirmDelivery`), never by a
                            client-side guess, and the button is disabled while
                            the request is in flight.
                        */}
                        {order.canConfirmDelivery ? (
                            <Button
                                size="sm"
                                variant="primary"
                                isDisabled={isBusy}
                                onPress={handleConfirmDelivery}
                                className="bg-success text-white hover:opacity-90 gap-1.5"
                            >
                                <PackageCheck className="size-3.5" />
                                <span>Confirm delivery received</span>
                            </Button>
                        ) : null}

                        {(viewerRole === 'buyer' || viewerRole === 'farmer') &&
                        !order.dispute &&
                        order.status !== 'CANCELLED' &&
                        order.status !== 'REFUNDED' ? (
                            <Button
                                size="sm"
                                variant="outline"
                                isDisabled={isBusy}
                                onPress={() => setIsDisputeModalOpen(true)}
                                className="gap-1.5"
                            >
                                <Scale className="size-3.5" />
                                <span>Open Dispute</span>
                            </Button>
                        ) : null}
                    </div>
                </div>
            </div>

            {order.dispute ? (
                <Card variant="default" className="border border-warning/40 bg-surface">
                    <Card.Content className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                        <div className="space-y-1">
                            <div className="flex items-center gap-2 font-semibold text-foreground">
                                <Scale className="size-4 text-warning" />
                                <span>Order Dispute ({order.dispute.status})</span>
                                <StatusBadge status={order.dispute.status} />
                            </div>
                            <p className="text-muted">
                                Subject: {order.dispute.reason}
                                {order.dispute.decision
                                    ? ` · Decision: ${order.dispute.decision}`
                                    : ''}
                            </p>
                        </div>
                        <Link
                            href={
                                viewerRole === 'buyer'
                                    ? '/dashboard/buyer/disputes'
                                    : viewerRole === 'farmer'
                                      ? '/dashboard/farmer/disputes'
                                      : '/dashboard/admin/disputes'
                            }
                            className="font-semibold text-accent hover:underline shrink-0"
                        >
                            View in Disputes
                        </Link>
                    </Card.Content>
                </Card>
            ) : null}

            {order.shortageFlagged ? (
                <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-lg border border-warning/40 bg-warning/10 p-4 text-xs text-foreground"
                >
                    <AlertTriangle className="size-4 shrink-0 text-warning mt-0.5" />
                    <span>
                        Actual confirmed harvest fell short of pre-order commitments. Packing is paused pending manual reconciliation.
                    </span>
                </div>
            ) : null}

            {order.cancellationRequest ? (
                <Card variant="default" className="border border-warning/40 bg-surface">
                    <Card.Content className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                        <div className="space-y-1">
                            <div className="flex items-center gap-2 font-semibold text-foreground">
                                <span>Customer Cancellation Request</span>
                                <StatusBadge
                                    status={order.cancellationRequest.status}
                                />
                            </div>
                            <p className="text-muted">
                                Reason: {order.cancellationRequest.reason}
                            </p>
                            {order.cancellationRequest.resolutionReason ? (
                                <p className="text-muted italic">
                                    Admin note:{' '}
                                    {order.cancellationRequest.resolutionReason}
                                </p>
                            ) : null}
                        </div>

                        {viewerRole === 'admin' &&
                        order.cancellationRequest.status === 'PENDING' ? (
                            <div className="flex items-center gap-2 shrink-0">
                                <Button
                                    size="sm"
                                    variant="outline"
                                    isDisabled={isBusy}
                                    onPress={() =>
                                        setReasonModal({
                                            kind: 'resolve_cancel',
                                            approve: false,
                                            requestId:
                                                order.cancellationRequest!.id,
                                        })
                                    }
                                >
                                    Deny Cancel
                                </Button>
                                <Button
                                    size="sm"
                                    variant="primary"
                                    isDisabled={isBusy}
                                    onPress={() =>
                                        setReasonModal({
                                            kind: 'resolve_cancel',
                                            approve: true,
                                            requestId:
                                                order.cancellationRequest!.id,
                                        })
                                    }
                                    className="bg-danger text-danger-foreground"
                                >
                                    Approve Cancel & Refund
                                </Button>
                            </div>
                        ) : null}
                    </Card.Content>
                </Card>
            ) : null}

            <OrderStatusTimeline
                currentStatus={order.status}
                history={order.history}
            />

            {/* Items & Address Snapshot */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <Card
                    variant="default"
                    className="lg:col-span-8 border border-border bg-surface"
                >
                    <Card.Header className="px-6 pt-5 pb-2 border-b border-border/60">
                        <Card.Title className="font-display text-base font-bold text-foreground">
                            Order Items ({order.items.length})
                        </Card.Title>
                    </Card.Header>
                    <Card.Content className="px-6 py-4 divide-y divide-border/60 text-xs">
                        {order.items.map((item) => (
                            <div key={item.id} className="py-3 space-y-3">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2">
                                            <span className="font-semibold text-sm text-foreground">
                                                {item.cropName}
                                                {item.variety
                                                    ? ` · ${item.variety}`
                                                    : ''}
                                            </span>
                                            <StatusBadge
                                                status={item.listingType}
                                            />
                                        </div>
                                        <p className="text-muted">
                                            {item.quantity} {item.unit} @{' '}
                                            {formatBdtMinor(
                                                item.unitPrice.amountMinor,
                                            )}{' '}
                                            / {item.unit}
                                            {item.expectedHarvestDate
                                                ? ` · Expected Harvest: ${item.expectedHarvestDate}`
                                                : ''}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <span className="font-mono text-sm font-bold text-foreground">
                                            {formatBdtMinor(
                                                item.lineTotal.amountMinor,
                                            )}
                                        </span>
                                        {viewerRole === 'buyer' &&
                                        order.status === 'DELIVERED' &&
                                        !item.review &&
                                        (item.canReview !== false ||
                                            actions.has('REVIEW_ITEM')) ? (
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                isDisabled={isBusy}
                                                onPress={() =>
                                                    setActiveItemReviewId(
                                                        activeItemReviewId ===
                                                            item.id
                                                            ? null
                                                            : item.id,
                                                    )
                                                }
                                                className="gap-1.5"
                                            >
                                                <MessageSquarePlus className="size-3.5" />
                                                <span>Review Item</span>
                                            </Button>
                                        ) : null}
                                        {viewerRole === 'farmer' &&
                                        item.canReviewBuyer === true ? (
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                isDisabled={isBusy}
                                                onPress={() =>
                                                    setActiveBuyerReviewId(
                                                        activeBuyerReviewId ===
                                                            item.id
                                                            ? null
                                                            : item.id,
                                                    )
                                                }
                                                className="gap-1.5"
                                            >
                                                <MessageSquarePlus className="size-3.5" />
                                                <span>Rate Buyer</span>
                                            </Button>
                                        ) : null}
                                    </div>
                                </div>

                                {item.review ? (
                                    <div className="rounded border border-border/60 bg-surface-secondary/30 p-3 space-y-1">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="font-semibold text-foreground">
                                                Your Product Review
                                            </span>
                                            <StatusBadge
                                                status={item.review.status}
                                            />
                                        </div>
                                        <div className="flex items-center gap-0.5">
                                            {[1, 2, 3, 4, 5].map((star) => (
                                                <Star
                                                    key={star}
                                                    className={`size-3.5 ${
                                                        star <=
                                                        item.review!.rating
                                                            ? 'fill-amber-500 text-amber-500'
                                                            : 'text-muted/35'
                                                    }`}
                                                />
                                            ))}
                                        </div>
                                        {item.review.status === 'REMOVED' ? (
                                            <p className="italic text-danger">
                                                Removed by moderation
                                                {item.review.removalReason
                                                    ? `: ${item.review.removalReason}`
                                                    : '.'}
                                            </p>
                                        ) : item.review.comment ? (
                                            <p className="text-foreground/90">
                                                {item.review.comment}
                                            </p>
                                        ) : null}
                                    </div>
                                ) : activeItemReviewId === item.id ? (
                                    <ReviewForm
                                        title={`Review ${item.cropName}`}
                                        subtitle="Rate produce quality, freshness, and grade accuracy."
                                        isSubmitting={isBusy}
                                        onCancel={() =>
                                            setActiveItemReviewId(null)
                                        }
                                        onSubmit={(payload) =>
                                            handleItemReviewSubmit(
                                                item.id,
                                                payload,
                                            )
                                        }
                                    />
                                ) : activeBuyerReviewId === item.id ? (
                                    <ReviewForm
                                        title={`Rate the buyer for ${item.cropName}`}
                                        subtitle="Rate the buyer's payment punctuality and order conduct."
                                        isSubmitting={isBusy}
                                        onCancel={() =>
                                            setActiveBuyerReviewId(null)
                                        }
                                        onSubmit={(payload) =>
                                            handleBuyerReviewSubmit(
                                                item.id,
                                                payload,
                                            )
                                        }
                                    />
                                ) : null}
                            </div>
                        ))}
                    </Card.Content>
                </Card>

                <Card
                    variant="default"
                    className="lg:col-span-4 border border-border bg-surface"
                >
                    <Card.Header className="px-6 pt-5 pb-2 border-b border-border/60">
                        <Card.Title className="font-display text-base font-bold text-foreground flex items-center gap-1.5">
                            <MapPin className="size-4 text-accent" />
                            <span>Delivery Snapshot & Totals</span>
                        </Card.Title>
                    </Card.Header>
                    <Card.Content className="px-6 py-4 space-y-4 text-xs">
                        <div className="rounded border border-border/60 bg-surface-secondary/40 p-3 space-y-1">
                            <p className="font-semibold text-foreground">
                                {order.addressSnapshot.recipient} ·{' '}
                                {order.addressSnapshot.phone}
                            </p>
                            <p className="text-muted">
                                {order.addressSnapshot.line1}
                                {order.addressSnapshot.line2
                                    ? `, ${order.addressSnapshot.line2}`
                                    : ''}
                                , {order.addressSnapshot.city},{' '}
                                {order.addressSnapshot.district}{' '}
                                {order.addressSnapshot.postalCode}
                            </p>
                        </div>

                        <div className="space-y-1.5">
                            <div className="flex justify-between text-muted">
                                <span>Products Subtotal</span>
                                <span className="font-mono text-foreground">
                                    {formatBdtMinor(
                                        order.productSubtotal.amountMinor,
                                    )}
                                </span>
                            </div>
                            <div className="flex justify-between text-muted">
                                <span>Delivery Charge</span>
                                <span className="font-mono text-foreground">
                                    {formatBdtMinor(order.deliveryFee.amountMinor)}
                                </span>
                            </div>
                            <div className="flex justify-between pt-2 border-t border-border text-sm font-bold">
                                <span>Order Total</span>
                                <span className="font-mono text-accent">
                                    {formatBdtMinor(order.total.amountMinor)}
                                </span>
                            </div>
                        </div>
                    </Card.Content>
                </Card>
            </div>

            {viewerRole === 'buyer' ? (
                <Card variant="default" className="border border-border bg-surface">
                    <Card.Header className="px-6 pt-5 pb-2 border-b border-border/60">
                        <Card.Title className="font-display text-base font-bold text-foreground flex items-center gap-2">
                            <Star className="size-4 text-amber-500" />
                            <span>Farmer Rating & Verification Feedback</span>
                        </Card.Title>
                        <Card.Description className="text-xs text-muted">
                            {order.status === 'DELIVERED'
                                ? 'Rate your overall experience with this producer (one farmer rating per delivered order).'
                                : 'Farmer ratings and product reviews unlock once the order status reaches Delivered.'}
                        </Card.Description>
                    </Card.Header>
                    <Card.Content className="px-6 py-4 text-xs">
                        {order.status !== 'DELIVERED' ? (
                            <p className="text-muted">
                                Current status: <strong>{order.status}</strong>. Once delivery is confirmed, you can rate{' '}
                                {order.farmerName ?? 'the farmer'} and each delivered item here.
                            </p>
                        ) : order.farmerRating ? (
                            <div className="rounded border border-border/60 bg-surface-secondary/30 p-3.5 space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="font-semibold text-foreground">
                                        Your Rating for{' '}
                                        {order.farmerName ?? 'Producer'}
                                    </span>
                                    <StatusBadge
                                        status={order.farmerRating.status}
                                    />
                                </div>
                                <div className="flex items-center gap-0.5">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                        <Star
                                            key={star}
                                            className={`size-4 ${
                                                star <=
                                                order.farmerRating!.rating
                                                    ? 'fill-amber-500 text-amber-500'
                                                    : 'text-muted/35'
                                            }`}
                                        />
                                    ))}
                                </div>
                                {order.farmerRating.status === 'REMOVED' ? (
                                    <p className="italic text-danger">
                                        Removed by moderation
                                        {order.farmerRating.removalReason
                                            ? `: ${order.farmerRating.removalReason}`
                                            : '.'}
                                    </p>
                                ) : order.farmerRating.comment ? (
                                    <p className="text-foreground/90">
                                        {order.farmerRating.comment}
                                    </p>
                                ) : null}
                            </div>
                        ) : order.canRateFarmer !== false ||
                          actions.has('RATE_FARMER') ? (
                            <ReviewForm
                                title={`Rate ${order.farmerName ?? 'Producer'}`}
                                subtitle="Evaluate communication, harvest readiness, and fulfillment accuracy."
                                submitLabel="Submit Farmer Rating"
                                isSubmitting={isBusy}
                                onSubmit={handleFarmerRatingSubmit}
                            />
                        ) : (
                            <p className="text-muted">
                                Farmer rating is not eligible for this order.
                            </p>
                        )}
                    </Card.Content>
                </Card>
            ) : null}

            <ReasonConfirmModal
                isOpen={Boolean(reasonModal)}
                title={
                    reasonModal?.kind === 'reject'
                        ? 'Reject Incoming Order'
                        : reasonModal?.kind === 'cancel'
                          ? 'Request Order Cancellation'
                          : reasonModal?.approve
                            ? 'Approve Cancellation & Refund'
                            : 'Reject Cancellation Request'
                }
                description={
                    reasonModal?.kind === 'reject'
                        ? 'Rejecting releases reserved stock and issues a simulated refund.'
                        : reasonModal?.kind === 'cancel'
                          ? 'Provide a reason for requesting order cancellation.'
                          : 'Record the administrative decision on this cancellation request.'
                }
                confirmLabel="Confirm"
                tone={
                    reasonModal?.kind === 'resolve_cancel' && !reasonModal.approve
                        ? 'warning'
                        : 'danger'
                }
                isSubmitting={isBusy}
                onClose={() => setReasonModal(null)}
                onConfirm={handleReasonConfirm}
            />

            <OpenDisputeModal
                isOpen={isDisputeModalOpen}
                orderId={order.id}
                onClose={() => setIsDisputeModalOpen(false)}
                onCreated={() => refetch()}
            />

            {(deliveryInfo || paymentInfo) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {deliveryInfo && (
                        <Card variant="default" className="border border-border bg-surface">
                            <Card.Header className="px-5 pt-4 pb-2">
                                <Card.Title className="text-sm font-semibold text-foreground flex items-center gap-2">
                                    <Truck className="size-4 text-accent" />
                                    Delivery Tracking
                                </Card.Title>
                            </Card.Header>
                            <Card.Content className="px-5 pb-4 text-xs space-y-1.5 text-muted">
                                <div>
                                    Status:{' '}
                                    <strong className="text-foreground">
                                        {deliveryInfo.delivery.status ?? 'PENDING'}
                                    </strong>
                                </div>
                                {deliveryInfo.delivery.trackingNumber && (
                                    <div>
                                        Tracking #:{' '}
                                        <strong className="font-mono text-foreground">
                                            {deliveryInfo.delivery.trackingNumber}
                                        </strong>
                                    </div>
                                )}
                                {deliveryInfo.delivery.deliveredAt && (
                                    <div>
                                        Delivered at:{' '}
                                        <strong className="text-foreground">
                                            {deliveryInfo.delivery.deliveredAt}
                                        </strong>
                                    </div>
                                )}
                            </Card.Content>
                        </Card>
                    )}

                    {paymentInfo && (
                        <Card variant="default" className="border border-border bg-surface">
                            <Card.Header className="px-5 pt-4 pb-2">
                                <Card.Title className="text-sm font-semibold text-foreground">
                                    Payment &amp; Commission Breakdown
                                </Card.Title>
                            </Card.Header>
                            <Card.Content className="px-5 pb-4 text-xs space-y-1.5 text-muted">
                                <div>
                                    Payment status:{' '}
                                    <strong className="text-foreground">
                                        {paymentInfo.payment?.status ?? 'PENDING'}
                                    </strong>
                                </div>
                                <div>
                                    Crop subtotal:{' '}
                                    <strong className="text-foreground">
                                        {paymentInfo.breakdown.subtotal}{' '}
                                        {paymentInfo.breakdown.currency}
                                    </strong>
                                </div>
                                <div>
                                    Delivery fee:{' '}
                                    <strong className="text-foreground">
                                        {paymentInfo.breakdown.deliveryFee}{' '}
                                        {paymentInfo.breakdown.currency}
                                    </strong>
                                </div>
                                <div>
                                    Platform commission (
                                    {paymentInfo.breakdown.ratePercent}%):{' '}
                                    <strong className="text-foreground">
                                        {paymentInfo.breakdown.commission}{' '}
                                        {paymentInfo.breakdown.currency}
                                    </strong>
                                </div>
                                <div>
                                    Farmer net receivable:{' '}
                                    <strong className="text-foreground">
                                        {paymentInfo.breakdown.farmerNet}{' '}
                                        {paymentInfo.breakdown.currency}
                                    </strong>
                                </div>
                                <div>
                                    Buyer total:{' '}
                                    <strong className="text-foreground">
                                        {paymentInfo.breakdown.customerTotal}{' '}
                                        {paymentInfo.breakdown.currency}
                                    </strong>
                                </div>
                            </Card.Content>
                        </Card>
                    )}
                </div>
            )}
        </div>
    );
}
