'use client';

import { useEffect, useState } from 'react';
import { BarChart3, Leaf, Loader2, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import {
    getAdminAnalytics,
    getCustomerAnalytics,
    getFarmerAnalytics,
    getSustainabilityAnalytics,
    type AnalyticsReport,
} from '@/features/analytics';

interface AnalyticsViewProps {
    role: 'admin' | 'farmer' | 'buyer';
}

function formatLabel(key: string): string {
    return key
        .replace(/([A-Z])/g, ' $1')
        .replace(/_/g, ' ')
        .replace(/^\w/, (c) => c.toUpperCase());
}

function MetricGrid({ data }: { data: AnalyticsReport }) {
    const entries = Object.entries(data).filter(
        ([, val]) =>
            typeof val === 'number' ||
            typeof val === 'string' ||
            typeof val === 'boolean',
    );
    const nested = Object.entries(data).filter(
        ([, val]) => val && typeof val === 'object',
    );

    return (
        <div className="space-y-6">
            {entries.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {entries.map(([key, val]) => (
                        <div
                            key={key}
                            className="rounded border border-border bg-surface p-4"
                        >
                            <div className="text-xs text-muted">
                                {formatLabel(key)}
                            </div>
                            <div className="mt-1 font-display text-2xl font-bold text-foreground">
                                {typeof val === 'number'
                                    ? val.toLocaleString()
                                    : String(val)}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {nested.map(([key, val]) => (
                <div
                    key={key}
                    className="rounded border border-border bg-surface p-4 space-y-3"
                >
                    <h3 className="text-sm font-bold text-foreground">
                        {formatLabel(key)}
                    </h3>
                    {Array.isArray(val) ? (
                        val.length === 0 ? (
                            <p className="text-xs text-muted">No records in this period.</p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs">
                                    <thead>
                                        <tr className="border-b border-border text-muted">
                                            {Object.keys(val[0] ?? {}).map((col) => (
                                                <th key={col} className="py-2 pr-4 font-semibold">
                                                    {formatLabel(col)}
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border/50">
                                        {val.slice(0, 20).map((row: any, idx: number) => (
                                            <tr key={idx}>
                                                {Object.values(row ?? {}).map((cell, ci) => (
                                                    <td key={ci} className="py-2 pr-4 text-foreground">
                                                        {typeof cell === 'object' && cell !== null
                                                            ? JSON.stringify(cell)
                                                            : String(cell ?? '—')}
                                                    </td>
                                                ))}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )
                    ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            {Object.entries(val as Record<string, any>).map(([sk, sv]) => (
                                <div
                                    key={sk}
                                    className="rounded bg-surface-secondary/50 p-3 text-xs"
                                >
                                    <div className="text-muted">{formatLabel(sk)}</div>
                                    <div className="mt-0.5 font-semibold text-foreground">
                                        {sv &&
                                        typeof sv === 'object' &&
                                        sv.quality === 'UNAVAILABLE' &&
                                        sv.value === null
                                            ? 'Not Available'
                                            : typeof sv === 'object' && sv !== null
                                              ? JSON.stringify(sv)
                                              : sv === null || sv === undefined
                                                ? 'Not Available'
                                                : String(sv)}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
}

export function AnalyticsView({ role }: AnalyticsViewProps) {
    const [groupBy, setGroupBy] = useState<'day' | 'month'>('day');
    const [from, setFrom] = useState('');
    const [to, setTo] = useState('');
    const [report, setReport] = useState<AnalyticsReport | null>(null);
    const [sustainability, setSustainability] = useState<AnalyticsReport | null>(null);
    const [loading, setLoading] = useState(true);

    const load = async (signal?: AbortSignal) => {
        setLoading(true);
        const params = {
            groupBy,
            ...(from ? { from } : {}),
            ...(to ? { to } : {}),
        };
        try {
            if (role === 'admin') {
                const [adm, sust] = await Promise.all([
                    getAdminAnalytics(params, signal),
                    getSustainabilityAnalytics(params, signal),
                ]);
                setReport(adm);
                setSustainability(sust);
            } else if (role === 'farmer') {
                setReport(await getFarmerAnalytics(params, signal));
            } else {
                setReport(await getCustomerAnalytics(params, signal));
            }
        } catch (err: any) {
            if (err?.name !== 'AbortError') {
                toast.error(err?.message || 'Failed to load analytics');
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const controller = new AbortController();
        load(controller.signal);
        return () => controller.abort();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [role, groupBy]);

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent">
                        <BarChart3 className="size-4" />
                        <span>LIVE ANALYTICS</span>
                    </div>
                    <h1 className="mt-1 font-display text-2xl font-bold text-foreground">
                        {role === 'admin'
                            ? 'Platform & Sustainability Analytics'
                            : role === 'farmer'
                              ? 'Farmer Sales & Crop Analytics'
                              : 'Buyer Spend & Order Analytics'}
                    </h1>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                    <input
                        type="date"
                        value={from}
                        onChange={(e) => setFrom(e.target.value)}
                        aria-label="From date"
                        className="rounded border border-border bg-surface px-2.5 py-1.5 text-foreground"
                    />
                    <input
                        type="date"
                        value={to}
                        onChange={(e) => setTo(e.target.value)}
                        aria-label="To date"
                        className="rounded border border-border bg-surface px-2.5 py-1.5 text-foreground"
                    />
                    <select
                        value={groupBy}
                        onChange={(e) =>
                            setGroupBy(e.target.value as 'day' | 'month')
                        }
                        aria-label="Group by"
                        className="rounded border border-border bg-surface px-2.5 py-1.5 text-foreground"
                    >
                        <option value="day">Daily</option>
                        <option value="month">Monthly</option>
                    </select>
                    <button
                        type="button"
                        onClick={() => load()}
                        className="inline-flex items-center gap-1 rounded bg-accent px-3 py-1.5 font-semibold text-accent-foreground hover:opacity-90 cursor-pointer"
                    >
                        <RefreshCw className="size-3.5" />
                        <span>Apply</span>
                    </button>
                </div>
            </div>

            {loading ? (
                <div className="flex items-center gap-2 py-12 justify-center text-xs text-muted">
                    <Loader2 className="size-4 animate-spin" />
                    <span>Loading analytics...</span>
                </div>
            ) : (
                <>
                    {report && <MetricGrid data={report} />}

                    {role === 'admin' && sustainability && (
                        <div className="space-y-4 pt-4 border-t border-border">
                            <div className="flex items-center gap-2 text-sm font-bold text-foreground">
                                <Leaf className="size-4 text-emerald-500" />
                                <span>Sustainability &amp; Traceability Report</span>
                            </div>
                            <MetricGrid data={sustainability} />
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
