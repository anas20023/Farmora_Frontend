'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
    BarChart3,
    Bot,
    Loader2,
    Percent,
    ShieldCheck,
    Truck,
    Users,
} from 'lucide-react';
import { getAdminAnalytics, type AnalyticsReport } from '@/features/analytics';
import {
    getAdminVerifications,
    listAdminDeliveries,
    type AdminDeliveryRecord,
    type VerificationRequestItem,
} from '@/features/administration';
import { formatBdtMinor } from '@/lib/api/contracts';

export default function AdminDashboardPage() {
    const [analytics, setAnalytics] = useState<AnalyticsReport | null>(null);
    const [verifications, setVerifications] = useState<VerificationRequestItem[]>([]);
    const [deliveries, setDeliveries] = useState<AdminDeliveryRecord[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const controller = new AbortController();
        async function load() {
            setLoading(true);
            try {
                const [aRes, vRes, dRes] = await Promise.allSettled([
                    getAdminAnalytics({ groupBy: 'day' }, controller.signal),
                    getAdminVerifications({ status: 'PENDING' }, controller.signal),
                    listAdminDeliveries({ status: 'PENDING', limit: 5 }, controller.signal),
                ]);
                if (aRes.status === 'fulfilled') setAnalytics(aRes.value);
                if (vRes.status === 'fulfilled') setVerifications(vRes.value);
                if (dRes.status === 'fulfilled') setDeliveries(dRes.value.data);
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
                        Platform Operations &amp; Moderation
                    </h1>
                    <p className="text-sm text-muted">
                        Producer verification queue, delivery dispatch, commission settings, and platform analytics
                    </p>
                </div>

                <Link
                    href="/dashboard/admin/users"
                    className="inline-flex items-center gap-1.5 rounded bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground hover:opacity-90 self-start"
                >
                    <Users className="size-3.5" />
                    <span>Manage Platform Users</span>
                </Link>
            </div>

            {loading ? (
                <div className="flex items-center justify-center gap-2 py-12 text-xs text-muted">
                    <Loader2 className="size-4 animate-spin" />
                    <span>Loading platform operations...</span>
                </div>
            ) : (
                <>
                    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 rounded border border-border bg-surface p-6">
                        <div>
                            <div className="text-xs font-medium text-muted">Total Users</div>
                            <div className="mt-1 font-display text-2xl font-bold text-foreground">
                                {Number(summary.totalUsers ?? 0)}
                            </div>
                        </div>
                        <div>
                            <div className="text-xs font-medium text-muted">Pending Verifications</div>
                            <div className="mt-1 font-display text-2xl font-bold text-foreground">
                                {verifications.length}
                            </div>
                        </div>
                        <div>
                            <div className="text-xs font-medium text-muted">Pending Deliveries</div>
                            <div className="mt-1 font-display text-2xl font-bold text-foreground">
                                {deliveries.length}
                            </div>
                        </div>
                        <div>
                            <div className="text-xs font-medium text-muted">Platform GMV</div>
                            <div className="mt-1 font-display text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                                {summary.totalGmvMinor !== undefined
                                    ? formatBdtMinor(Number(summary.totalGmvMinor))
                                    : summary.totalRevenueMinor !== undefined
                                      ? formatBdtMinor(Number(summary.totalRevenueMinor))
                                      : '৳0'}
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                        <Link
                            href="/dashboard/admin/verifications"
                            className="rounded border border-border bg-surface p-4 hover:border-accent/50 transition-colors space-y-1"
                        >
                            <ShieldCheck className="size-4 text-accent" />
                            <div className="font-bold text-foreground">Farm &amp; Farmer Verifications</div>
                            <div className="text-muted">Review pending applications</div>
                        </Link>
                        <Link
                            href="/dashboard/admin/deliveries"
                            className="rounded border border-border bg-surface p-4 hover:border-accent/50 transition-colors space-y-1"
                        >
                            <Truck className="size-4 text-accent" />
                            <div className="font-bold text-foreground">Delivery Queue</div>
                            <div className="text-muted">Assign partners &amp; update status</div>
                        </Link>
                        <Link
                            href="/dashboard/admin/ai-knowledge"
                            className="rounded border border-border bg-surface p-4 hover:border-accent/50 transition-colors space-y-1"
                        >
                            <Bot className="size-4 text-accent" />
                            <div className="font-bold text-foreground">AI &amp; Knowledge Base</div>
                            <div className="text-muted">Manage RAG documents &amp; metrics</div>
                        </Link>
                        <Link
                            href="/dashboard/admin/settings"
                            className="rounded border border-border bg-surface p-4 hover:border-accent/50 transition-colors space-y-1"
                        >
                            <Percent className="size-4 text-accent" />
                            <div className="font-bold text-foreground">Commission &amp; Fees</div>
                            <div className="text-muted">Configure platform fee rates</div>
                        </Link>
                    </div>

                    <div className="flex justify-end">
                        <Link
                            href="/dashboard/admin/analytics"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline"
                        >
                            <BarChart3 className="size-3.5" />
                            <span>Open Full Analytics &amp; Sustainability Report</span>
                        </Link>
                    </div>
                </>
            )}
        </div>
    );
}
