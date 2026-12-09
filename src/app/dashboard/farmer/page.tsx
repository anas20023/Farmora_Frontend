'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
    ArrowUpRight,
    Bot,
    Loader2,
    Package,
    Sprout,
    Tractor,
} from 'lucide-react';
import { getFarmerAnalytics, type AnalyticsReport } from '@/features/analytics';
import { getFarmerRecommendations, type FarmerRecommendationItem } from '@/features/agri-ai';
import { getMyFarms } from '@/features/farms-plots/api';
import type { FarmRecord } from '@/features/farms-plots/types';
import { getOrders } from '@/features/orders-fulfillment/api';
import type { OrderListRecord } from '@/features/orders-fulfillment/types';
import { formatBdtMinor } from '@/lib/api/contracts';

export default function FarmerDashboardPage() {
    const [analytics, setAnalytics] = useState<AnalyticsReport | null>(null);
    const [farms, setFarms] = useState<FarmRecord[]>([]);
    const [orders, setOrders] = useState<OrderListRecord[]>([]);
    const [recs, setRecs] = useState<FarmerRecommendationItem[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const controller = new AbortController();
        async function load() {
            setLoading(true);
            try {
                const [aRes, fRes, oRes, rRes] = await Promise.allSettled([
                    getFarmerAnalytics({ groupBy: 'day' }, controller.signal),
                    getMyFarms(controller.signal),
                    getOrders({ limit: 5 }, controller.signal),
                    getFarmerRecommendations({ limit: 4, explain: true }, controller.signal),
                ]);
                if (aRes.status === 'fulfilled') setAnalytics(aRes.value);
                if (fRes.status === 'fulfilled') setFarms(fRes.value);
                if (oRes.status === 'fulfilled') setOrders(oRes.value.data);
                if (rRes.status === 'fulfilled') setRecs(rRes.value.items);
            } finally {
                setLoading(false);
            }
        }
        load();
        return () => controller.abort();
    }, []);

    const summary = (analytics?.summary ?? analytics ?? {}) as Record<string, any>;

    return (
        <div data-ui="true" className="space-y-8">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-border">
                <div>
                    <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
                        Farmer Production Console
                    </h1>
                    <p className="text-sm text-muted">
                        Manage your verified farms, crop cycles, listings, and incoming buyer orders
                    </p>
                </div>

                <div className="flex flex-wrap gap-2">
                    <Link
                        href="/dashboard/farmer/agri-ai"
                        className="inline-flex items-center gap-1.5 rounded border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-surface-secondary"
                    >
                        <Bot className="size-3.5 text-accent" />
                        <span>AgriAI Assistant</span>
                    </Link>
                    <Link
                        href="/dashboard/farmer/listings/new"
                        className="inline-flex items-center gap-1.5 rounded bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground hover:opacity-90"
                    >
                        <span>New Listing</span>
                        <ArrowUpRight className="size-3.5" />
                    </Link>
                </div>
            </div>

            {loading ? (
                <div className="flex items-center justify-center gap-2 py-12 text-xs text-muted">
                    <Loader2 className="size-4 animate-spin" />
                    <span>Loading farmer console...</span>
                </div>
            ) : (
                <>
                    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 rounded border border-border bg-surface p-6">
                        <div>
                            <div className="text-xs font-medium text-muted">Registered Farms</div>
                            <div className="mt-1 font-display text-2xl font-bold text-foreground">
                                {Number(summary.totalFarms ?? farms.length)}
                            </div>
                        </div>
                        <div>
                            <div className="text-xs font-medium text-muted">Active Listings</div>
                            <div className="mt-1 font-display text-2xl font-bold text-foreground">
                                {Number(summary.activeListings ?? 0)}
                            </div>
                        </div>
                        <div>
                            <div className="text-xs font-medium text-muted">Orders Received</div>
                            <div className="mt-1 font-display text-2xl font-bold text-foreground">
                                {Number(summary.totalOrders ?? orders.length)}
                            </div>
                        </div>
                        <div>
                            <div className="text-xs font-medium text-muted">Net Revenue</div>
                            <div className="mt-1 font-display text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                                {summary.netRevenueMinor !== undefined
                                    ? formatBdtMinor(Number(summary.netRevenueMinor))
                                    : summary.totalRevenueMinor !== undefined
                                      ? formatBdtMinor(Number(summary.totalRevenueMinor))
                                      : '৳0'}
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="rounded border border-border bg-surface p-5 space-y-3">
                            <div className="flex items-center justify-between">
                                <h2 className="font-display text-base font-bold text-foreground flex items-center gap-2">
                                    <Tractor className="size-4 text-accent" />
                                    <span>Your Farms</span>
                                </h2>
                                <Link
                                    href="/dashboard/farmer/farms"
                                    className="text-xs font-semibold text-accent hover:underline"
                                >
                                    Manage farms
                                </Link>
                            </div>
                            {farms.length === 0 ? (
                                <p className="text-xs text-muted py-4">
                                    No farms registered yet. Add your first farm to start tracking crops.
                                </p>
                            ) : (
                                <div className="divide-y divide-border/60 text-xs">
                                    {farms.map((farm) => (
                                        <Link
                                            key={farm.id}
                                            href={`/dashboard/farmer/farms/${encodeURIComponent(farm.id)}`}
                                            className="flex items-center justify-between py-2.5 hover:bg-surface-secondary/40 px-2 rounded"
                                        >
                                            <div>
                                                <div className="font-semibold text-foreground">
                                                    {farm.name}
                                                </div>
                                                <div className="text-muted">
                                                    {farm.location} · {farm.soilType}
                                                </div>
                                            </div>
                                            <span className="text-accent font-medium">
                                                {farm.verificationStatus}
                                            </span>
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="rounded border border-border bg-surface p-5 space-y-3">
                            <div className="flex items-center justify-between">
                                <h2 className="font-display text-base font-bold text-foreground flex items-center gap-2">
                                    <Package className="size-4 text-accent" />
                                    <span>Recent Incoming Orders</span>
                                </h2>
                                <Link
                                    href="/dashboard/farmer/orders"
                                    className="text-xs font-semibold text-accent hover:underline"
                                >
                                    View all
                                </Link>
                            </div>
                            {orders.length === 0 ? (
                                <p className="text-xs text-muted py-4">
                                    No incoming orders yet.
                                </p>
                            ) : (
                                <div className="divide-y divide-border/60 text-xs">
                                    {orders.map((o) => (
                                        <Link
                                            key={o.id}
                                            href={`/dashboard/farmer/orders/${encodeURIComponent(o.id)}`}
                                            className="flex items-center justify-between py-2.5 hover:bg-surface-secondary/40 px-2 rounded"
                                        >
                                            <div>
                                                <div className="font-semibold text-foreground">
                                                    #{o.id.slice(0, 8)}
                                                </div>
                                                <div className="text-muted">
                                                    {o.customerName || 'Buyer'} · {o.status}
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
                    </div>

                    {recs.length > 0 && (
                        <div className="rounded border border-border bg-surface p-5 space-y-3">
                            <h2 className="font-display text-base font-bold text-foreground flex items-center gap-2">
                                <Sprout className="size-4 text-accent" />
                                <span>AgriAI Planning Recommendations</span>
                            </h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                                {recs.map((rec, i) => (
                                    <div
                                        key={rec.id ?? i}
                                        className="rounded border border-border/60 bg-surface-secondary/30 p-3 space-y-1"
                                    >
                                        {rec.title && (
                                            <div className="font-semibold text-foreground">
                                                {rec.title}
                                            </div>
                                        )}
                                        <p className="text-muted">{rec.recommendation}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
