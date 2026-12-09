'use client';

import { useState, type FormEvent } from 'react';
import { Button } from '@heroui/react';
import { CalendarRange } from 'lucide-react';
import toast from 'react-hot-toast';
import {
    GROUP_BY_OPTIONS,
    validateDateRange,
} from '@/features/analytics-sustainability/schemas';
import type { AnalyticsGroupBy } from '@/features/analytics-sustainability/types';

interface DateRangeFilterProps {
    from: string;
    to: string;
    groupBy?: AnalyticsGroupBy;
    region?: string;
    showGroupBy?: boolean;
    showRegion?: boolean;
    onApply: (next: {
        from: string;
        to: string;
        groupBy?: AnalyticsGroupBy;
        region?: string;
    }) => void;
}

export function DateRangeFilter({
    from,
    to,
    groupBy = 'day',
    region = '',
    showGroupBy = true,
    showRegion = false,
    onApply,
}: DateRangeFilterProps) {
    const [draftFrom, setDraftFrom] = useState(from);
    const [draftTo, setDraftTo] = useState(to);
    const [draftGroupBy, setDraftGroupBy] = useState<AnalyticsGroupBy>(groupBy);
    const [draftRegion, setDraftRegion] = useState(region);

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const err = validateDateRange(draftFrom, draftTo);
        if (err) {
            toast.error(err);
            return;
        }
        onApply({
            from: draftFrom,
            to: draftTo,
            ...(showGroupBy ? { groupBy: draftGroupBy } : {}),
            ...(showRegion ? { region: draftRegion.trim() } : {}),
        });
    };

    return (
        <form
            onSubmit={handleSubmit}
            className="rounded-lg border border-border bg-surface p-3.5 sm:p-4 space-y-2 text-xs"
        >
            <div className="flex flex-wrap items-end gap-3">
                <div className="space-y-1">
                    <label
                        htmlFor="analytics-from-date"
                        className="block font-semibold text-muted"
                    >
                        From (UTC Date)
                    </label>
                    <input
                        id="analytics-from-date"
                        type="date"
                        value={draftFrom}
                        onChange={(e) => setDraftFrom(e.target.value)}
                        className="rounded border border-border bg-background px-2.5 py-1.5 text-foreground focus:border-accent focus:outline-none"
                    />
                </div>

                <div className="space-y-1">
                    <label
                        htmlFor="analytics-to-date"
                        className="block font-semibold text-muted"
                    >
                        To (UTC Date)
                    </label>
                    <input
                        id="analytics-to-date"
                        type="date"
                        value={draftTo}
                        onChange={(e) => setDraftTo(e.target.value)}
                        className="rounded border border-border bg-background px-2.5 py-1.5 text-foreground focus:border-accent focus:outline-none"
                    />
                </div>

                {showGroupBy ? (
                    <div className="space-y-1">
                        <label
                            htmlFor="analytics-group-by"
                            className="block font-semibold text-muted"
                        >
                            Granularity
                        </label>
                        <select
                            id="analytics-group-by"
                            value={draftGroupBy}
                            onChange={(e) =>
                                setDraftGroupBy(
                                    e.target.value as AnalyticsGroupBy,
                                )
                            }
                            className="rounded border border-border bg-background px-2.5 py-1.5 text-foreground focus:border-accent focus:outline-none"
                        >
                            {GROUP_BY_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    </div>
                ) : null}

                {showRegion ? (
                    <div className="space-y-1">
                        <label
                            htmlFor="analytics-region-filter"
                            className="block font-semibold text-muted"
                        >
                            District / Region
                        </label>
                        <input
                            id="analytics-region-filter"
                            type="text"
                            placeholder="All regions"
                            value={draftRegion}
                            onChange={(e) => setDraftRegion(e.target.value)}
                            className="w-40 rounded border border-border bg-background px-2.5 py-1.5 text-foreground focus:border-accent focus:outline-none"
                        />
                    </div>
                ) : null}

                <Button
                    type="submit"
                    size="sm"
                    variant="primary"
                    className="bg-accent text-accent-foreground hover:bg-accent-hover gap-1.5 font-semibold"
                >
                    <CalendarRange className="size-3.5" />
                    <span>Apply Filter</span>
                </Button>
            </div>

            <p className="text-[11px] text-muted">
                Window queries UTC date bounds (display preference: Asia/Dhaka, currency: BDT ৳). Realized metrics include delivered, paid, non-refunded orders only.
            </p>
        </form>
    );
}
