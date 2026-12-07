import { Star } from 'lucide-react';
import type { RatingSummary as RatingSummaryData } from '@/features/reviews/types';

interface RatingSummaryProps {
    summary: RatingSummaryData;
    title?: string;
}

export function RatingSummary({
    summary,
    title = 'Verified Rating Summary',
}: RatingSummaryProps) {
    const hasRatings =
        summary.averageRating !== null && summary.totalCount > 0;
    const roundedStars = hasRatings ? Math.round(summary.averageRating ?? 0) : 0;

    return (
        <div className="rounded-lg border border-border bg-surface-secondary/40 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                        {title}
                    </p>
                    <div className="mt-1 flex items-center gap-2">
                        <span className="font-display text-2xl font-bold text-foreground">
                            {hasRatings
                                ? summary.averageRating?.toFixed(1)
                                : '—'}
                        </span>
                        <div className="flex items-center gap-0.5">
                            {[1, 2, 3, 4, 5].map((star) => (
                                <Star
                                    key={star}
                                    className={`size-4 ${
                                        star <= roundedStars
                                            ? 'fill-amber-500 text-amber-500'
                                            : 'text-muted/40'
                                    }`}
                                    aria-hidden="true"
                                />
                            ))}
                        </div>
                    </div>
                </div>
                <div className="text-right text-xs text-muted">
                    <span className="font-semibold text-foreground">
                        {summary.totalCount}
                    </span>{' '}
                    visible {summary.totalCount === 1 ? 'review' : 'reviews'}
                </div>
            </div>

            {summary.distribution && summary.totalCount > 0 ? (
                <div className="space-y-1.5 pt-2 border-t border-border/60 text-xs">
                    {([5, 4, 3, 2, 1] as const).map((star) => {
                        const count = summary.distribution?.[star] ?? 0;
                        const pct =
                            summary.totalCount > 0
                                ? Math.round((count / summary.totalCount) * 100)
                                : 0;
                        return (
                            <div
                                key={star}
                                className="flex items-center gap-2 text-muted"
                            >
                                <span className="w-8 font-mono">{star}★</span>
                                <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-secondary">
                                    <div
                                        className="h-full rounded-full bg-amber-500"
                                        style={{ width: `${pct}%` }}
                                    />
                                </div>
                                <span className="w-8 text-right font-mono">
                                    {count}
                                </span>
                            </div>
                        );
                    })}
                </div>
            ) : null}
        </div>
    );
}
