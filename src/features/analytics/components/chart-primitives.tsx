'use client';

import type { ReactNode } from 'react';
import { BarChart3 } from 'lucide-react';
import type { ChartTheme } from './chart-theme';

export {
    formatAmount,
    formatAxisAmount,
    formatCount,
} from './chart-format';

/**
 * Shared chart primitives.
 *
 * Every chart on the overview pages uses these so that the framing, the
 * tooltip behaviour and the empty states stay consistent — and so a chart
 * with no data reads as "nothing to show yet" rather than as a broken axis.
 */

export function ChartCard({
    title,
    subtitle,
    action,
    children,
    className = '',
}: {
    title: string;
    subtitle?: string;
    action?: ReactNode;
    children: ReactNode;
    className?: string;
}) {
    return (
        <section
            className={`rounded border border-border bg-surface p-5 ${className}`}
        >
            <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                    <h3 className="font-display text-sm font-bold text-foreground">
                        {title}
                    </h3>
                    {subtitle ? (
                        <p className="mt-0.5 text-xs text-muted">{subtitle}</p>
                    ) : null}
                </div>
                {action}
            </div>
            {children}
        </section>
    );
}

export function ChartEmptyState({
    message = 'No data for the selected period.',
}: {
    message?: string;
}) {
    return (
        <div className="flex flex-col items-center justify-center gap-2 rounded border border-dashed border-border py-12 text-center">
            <BarChart3 className="size-5 text-muted" aria-hidden="true" />
            <p className="text-xs text-muted">{message}</p>
        </div>
    );
}

/** Shared tooltip body. Receives the formatted payload from Recharts. */
export function ChartTooltip({
    active,
    label,
    payload,
    formatter,
    labelFormatter,
}: {
    active?: boolean;
    label?: string | number;
    payload?: Array<{
        name?: string;
        value?: number | string;
        color?: string;
        dataKey?: string | number;
        payload?: Record<string, unknown>;
    }>;
    formatter?: (value: number, name: string) => string;
    labelFormatter?: (label: string | number) => string;
}) {
    if (!active || !payload || payload.length === 0) return null;

    const heading = labelFormatter
        ? labelFormatter(label ?? '')
        : String(label ?? '');

    return (
        <div className="rounded border border-border bg-surface px-3 py-2 shadow-lg">
            {heading ? (
                <div className="mb-1 text-[11px] font-semibold text-foreground">
                    {heading}
                </div>
            ) : null}
            <div className="flex flex-col gap-0.5">
                {payload.map((entry, index) => {
                    const raw = Number(entry.value ?? 0);
                    const text = formatter
                        ? formatter(raw, entry.name ?? String(entry.dataKey ?? ''))
                        : raw.toLocaleString('en-BD');
                    return (
                        <div
                            key={`${entry.dataKey ?? index}`}
                            className="flex items-center gap-2 text-[11px]"
                        >
                            <span
                                className="size-2 shrink-0 rounded-full"
                                style={{ background: entry.color }}
                                aria-hidden="true"
                            />
                            <span className="text-muted">{entry.name}</span>
                            <span className="ml-auto font-semibold text-foreground">
                                {text}
                            </span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

/** Common axis styling so every chart's axes match. */
export function axisProps(theme: ChartTheme) {
    return {
        stroke: theme.border,
        tick: { fill: theme.muted, fontSize: 11 },
        tickLine: false,
        axisLine: false,
    } as const;
}
