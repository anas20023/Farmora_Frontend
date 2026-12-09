import type { AnalyticsGroupBy } from './types';

export function getDefaultDateRange(): { from: string; to: string } {
    const end = new Date();
    const start = new Date(end.getTime() - 30 * 24 * 60 * 60 * 1000);
    return {
        from: start.toISOString().slice(0, 10),
        to: end.toISOString().slice(0, 10),
    };
}

export function validateDateRange(from: string, to: string): string | null {
    if (from && to && from > to) {
        return '"From" date cannot be later than "To" date.';
    }
    return null;
}

export const GROUP_BY_OPTIONS: ReadonlyArray<{
    value: AnalyticsGroupBy;
    label: string;
}> = [
    { value: 'day', label: 'Daily' },
    { value: 'week', label: 'Weekly' },
    { value: 'month', label: 'Monthly' },
];
