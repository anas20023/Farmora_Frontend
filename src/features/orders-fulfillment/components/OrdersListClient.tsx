'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Package } from 'lucide-react';
import {
    EmptyState,
    ForbiddenState,
    LoadingSkeleton,
    RetryableError,
    StatusBadge,
} from '@/components/common/feedback';
import { useBffQuery } from '@/hooks/useBffQuery';
import { formatBdtMinor } from '@/lib/api/contracts';
import { getOrders } from '@/features/orders-fulfillment/api';
import { SRS_ORDER_STAGES } from '@/features/orders-fulfillment/schemas';

interface OrdersListClientProps {
    viewerRole: 'buyer' | 'farmer' | 'admin';
}

export function OrdersListClient({ viewerRole }: OrdersListClientProps) {
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [typeFilter, setTypeFilter] = useState('ALL');

    const fetcher = useCallback(
        (signal: AbortSignal) =>
            getOrders({ status: statusFilter, type: typeFilter }, signal),
        [statusFilter, typeFilter],
    );

    const { data, isLoading, error, errorStatus, refetch } =
        useBffQuery(fetcher);
    const orders = data?.data ?? [];

    const baseDetailPath =
        viewerRole === 'buyer'
            ? '/dashboard/buyer/orders'
            : viewerRole === 'farmer'
              ? '/dashboard/farmer/orders'
              : '/dashboard/admin/orders';

    const title =
        viewerRole === 'buyer'
            ? 'My Orders & History'
            : viewerRole === 'farmer'
              ? 'Incoming Fulfillment Orders'
              : 'Platform Order Oversight';

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border/60">
                <div>
                    <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
                        {title}
                    </h1>
                    <p className="text-sm text-muted">
                        Track order stages, payment settlement, delivery status, and pre-order harvest readiness.
                    </p>
                </div>

                {viewerRole === 'buyer' ? (
                    <Link
                        href="/marketplace"
                        className="inline-flex items-center gap-1.5 rounded bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground hover:bg-accent-hover transition-colors"
                    >
                        <span>Shop Marketplace</span>
                        <ArrowRight className="size-3.5" />
                    </Link>
                ) : null}
            </div>

            {/* Filters */}
            <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-surface p-3 sm:p-4 text-xs">
                <div className="flex items-center gap-2">
                    <label
                        htmlFor="orders-status-filter"
                        className="font-semibold text-muted"
                    >
                        Order Status:
                    </label>
                    <select
                        id="orders-status-filter"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="rounded border border-border bg-background px-2.5 py-1.5 text-foreground focus:border-accent focus:outline-none"
                    >
                        <option value="ALL">All Statuses</option>
                        {SRS_ORDER_STAGES.map((stage) => (
                            <option key={stage.key} value={stage.key}>
                                {stage.label}
                            </option>
                        ))}
                        <option value="REJECTED">Rejected</option>
                        <option value="CANCELLED">Cancelled</option>
                    </select>
                </div>

                <div className="flex items-center gap-2">
                    <label
                        htmlFor="orders-type-filter"
                        className="font-semibold text-muted"
                    >
                        Order Type:
                    </label>
                    <select
                        id="orders-type-filter"
                        value={typeFilter}
                        onChange={(e) => setTypeFilter(e.target.value)}
                        className="rounded border border-border bg-background px-2.5 py-1.5 text-foreground focus:border-accent focus:outline-none"
                    >
                        <option value="ALL">All (Harvested & Pre-Order)</option>
                        <option value="HARVESTED">Harvested</option>
                        <option value="PREORDER">Pre-Order</option>
                    </select>
                </div>
            </div>

            {isLoading ? (
                <LoadingSkeleton
                    variant="list"
                    count={4}
                    label="Loading orders"
                />
            ) : errorStatus === 403 ? (
                <ForbiddenState
                    title="Orders access restricted"
                    description="You do not have permission to view these order records."
                    backHref="/dashboard"
                    backLabel="Return to Dashboard"
                />
            ) : error ? (
                <RetryableError
                    title="Unable to load orders"
                    message={error}
                    onRetry={refetch}
                />
            ) : orders.length === 0 ? (
                <EmptyState
                    title="No orders found"
                    description={
                        viewerRole === 'buyer'
                            ? 'Completed checkout payments generate trackable orders here.'
                            : 'No customer orders match the selected filters yet.'
                    }
                    icon={<Package className="size-6 text-accent" />}
                />
            ) : (
                <div className="space-y-3">
                    {orders.map((order) => (
                        <article
                            key={order.id}
                            className="rounded-lg border border-border bg-surface p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                        >
                            <div className="space-y-1.5">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-mono text-sm font-bold text-foreground">
                                        Order #{order.id.slice(0, 8)}
                                    </span>
                                    <StatusBadge status={order.status} />
                                    {order.listingTypes?.map((lt) => (
                                        <StatusBadge key={lt} status={lt} />
                                    ))}
                                    {order.shortageFlagged ? (
                                        <StatusBadge
                                            status="PENDING"
                                            label="Shortage Flagged"
                                            tone="warning"
                                        />
                                    ) : null}
                                    <StatusBadge
                                        status={order.paymentStatus}
                                        label={`Pay: ${order.paymentStatus}`}
                                    />
                                    <StatusBadge
                                        status={order.deliveryStatus}
                                        label={`Delivery: ${order.deliveryStatus}`}
                                    />
                                </div>

                                <p className="text-xs text-muted">
                                    Placed {order.createdAt.slice(0, 10)}
                                    {order.farmerName
                                        ? ` · Farmer: ${order.farmerName}`
                                        : ''}
                                    {order.customerName
                                        ? ` · Customer: ${order.customerName}`
                                        : ''}
                                    {order.shortageFlagged
                                        ? ' · ⚠️ Harvest shortage flagged'
                                        : ''}
                                </p>
                            </div>

                            <div className="flex items-center justify-between lg:justify-end gap-4 shrink-0">
                                <span className="font-mono text-base font-bold text-accent">
                                    {formatBdtMinor(order.total.amountMinor)}
                                </span>
                                <Link
                                    href={`${baseDetailPath}/${order.id}`}
                                    className="inline-flex items-center gap-1.5 rounded bg-accent px-3 py-2 text-xs font-semibold text-accent-foreground hover:bg-accent-hover transition-colors"
                                >
                                    <span>View Order</span>
                                    <ArrowRight className="size-3.5" />
                                </Link>
                            </div>
                        </article>
                    ))}
                </div>
            )}
        </div>
    );
}
