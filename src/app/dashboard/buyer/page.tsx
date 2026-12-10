'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
    ArrowUpRight,
    Package,
    ShoppingBag,
    Sparkles,
} from 'lucide-react';
import { LoadingSkeleton } from '@/components/common/feedback';
import { OverviewAnalytics } from '@/features/analytics/components/OverviewAnalytics';
import { getCustomerRecommendations, type CustomerRecommendationItem } from '@/features/agri-ai';
import { getOrders } from '@/features/orders-fulfillment/api';
import type { OrderListRecord } from '@/features/orders-fulfillment/types';
import { formatBdtMinor } from '@/lib/api/contracts';

export default function BuyerDashboardPage() {
    const [orders, setOrders] = useState<OrderListRecord[]>([]);
    const [recs, setRecs] = useState<CustomerRecommendationItem[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const controller = new AbortController();
        async function load() {
            setLoading(true);
            try {
                const orderResult = await getOrders({ limit: 5 }, controller.signal);
                if (!controller.signal.aborted) setOrders(orderResult.data);
            } catch {
                // The dashboard remains usable when the optional order preview fails.
            } finally {
                setLoading(false);
            }

            // Recommendations are optional and may call an external AI service;
            // do not keep the core dashboard behind that request.
            void getCustomerRecommendations({ limit: 4, explain: true }, controller.signal)
                .then((result) => {
                    if (!controller.signal.aborted) setRecs(result.items);
                })
                .catch(() => undefined);
        }
        load();
        return () => controller.abort();
    }, []);

    return (
        <div data-ui="true" className="space-y-8">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-border">
                <div>
                    <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
                        Buyer Overview
                    </h1>
                    <p className="text-sm text-muted">
                        Track active orders, pre-orders, and personalized marketplace picks
                    </p>
                </div>

                <div className="flex flex-wrap gap-2">
                    <Link
                        href="/marketplace"
                        className="inline-flex items-center gap-1.5 rounded bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground hover:opacity-90"
                    >
                        <ShoppingBag className="size-3.5" />
                        <span>Browse Marketplace</span>
                        <ArrowUpRight className="size-3.5" />
                    </Link>
                </div>
            </div>

            {loading ? (
                <LoadingSkeleton
                    variant="dashboard"
                    label="Loading buyer dashboard"
                />
            ) : (
                <>
                    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 rounded border border-border bg-surface p-6">
                        <div>
                            <div className="text-xs font-medium text-muted">Total Orders</div>
                            <div className="mt-1 font-display text-2xl font-bold text-foreground">
                                {orders.length}
                            </div>
                        </div>
                        <div>
                            <div className="text-xs font-medium text-muted">Active / Pending</div>
                            <div className="mt-1 font-display text-2xl font-bold text-foreground">
                                {orders.filter(
                                    (o) =>
                                        o.status !== 'DELIVERED' &&
                                        o.status !== 'CANCELLED',
                                ).length}
                            </div>
                        </div>
                        <div>
                            <div className="text-xs font-medium text-muted">Delivered</div>
                            <div className="mt-1 font-display text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                                {orders.filter((o) => o.status === 'DELIVERED').length}
                            </div>
                        </div>
                        <div className="flex items-end">
                            <Link
                                href="/dashboard/buyer/orders"
                                className="text-xs font-semibold text-accent hover:underline"
                            >
                                View all orders →
                            </Link>
                        </div>
                    </div>

                    <OverviewAnalytics role="buyer" />

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="rounded border border-border bg-surface p-5 space-y-3">
                            <div className="flex items-center justify-between">
                                <h2 className="font-display text-base font-bold text-foreground flex items-center gap-2">
                                    <Package className="size-4 text-accent" />
                                    <span>Recent Orders</span>
                                </h2>
                                <Link
                                    href="/dashboard/buyer/orders"
                                    className="text-xs font-semibold text-accent hover:underline"
                                >
                                    View all
                                </Link>
                            </div>
                            {orders.length === 0 ? (
                                <p className="text-xs text-muted py-4">
                                    No orders yet. Visit the marketplace to place an order or pre-order.
                                </p>
                            ) : (
                                <div className="divide-y divide-border/60 text-xs">
                                    {orders.map((o) => (
                                        <Link
                                            key={o.id}
                                            href={`/dashboard/buyer/orders/${encodeURIComponent(o.id)}`}
                                            className="flex items-center justify-between py-2.5 hover:bg-surface-secondary/40 px-2 rounded"
                                        >
                                            <div>
                                                <div className="font-semibold text-foreground">
                                                    #{o.id.slice(0, 8)}
                                                </div>
                                                <div className="text-muted">
                                                    {o.farmerName || 'Verified Farm'} · {o.status}
                                                </div>
                                            </div>
                                            <div className="font-semibold text-foreground">
                                                {formatBdtMinor(o.total?.amountMinor ?? 0)}
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="rounded border border-border bg-surface p-5 space-y-3">
                            <div className="flex items-center justify-between">
                                <h2 className="font-display text-base font-bold text-foreground flex items-center gap-2">
                                    <Sparkles className="size-4 text-accent" />
                                    <span>Recommended for You</span>
                                </h2>
                                <Link
                                    href="/dashboard/buyer/saved"
                                    className="text-xs font-semibold text-accent hover:underline"
                                >
                                    See more
                                </Link>
                            </div>
                            {recs.length === 0 ? (
                                <p className="text-xs text-muted py-4">
                                    Set your crop preferences in your profile to get tailored recommendations.
                                </p>
                            ) : (
                                <div className="space-y-2.5 text-xs">
                                    {recs.map((item, idx) => {
                                        const id = item.listingId ?? item.id;
                                        return (
                                            <div
                                                key={id ?? idx}
                                                className="flex items-center justify-between rounded border border-border/60 bg-surface-secondary/30 p-3"
                                            >
                                                <div>
                                                    <div className="font-semibold text-foreground">
                                                        {item.title}
                                                    </div>
                                                    <div className="text-muted">
                                                        {item.farmName || 'Verified Farm'}
                                                        {item.pricePerUnit !== undefined
                                                            ? ` · ৳${item.pricePerUnit}/${item.unit || 'kg'}`
                                                            : ''}
                                                    </div>
                                                </div>
                                                {id && (
                                                    <Link
                                                        href={`/marketplace/${encodeURIComponent(id)}`}
                                                        className="text-accent font-semibold hover:underline"
                                                    >
                                                        View
                                                    </Link>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
