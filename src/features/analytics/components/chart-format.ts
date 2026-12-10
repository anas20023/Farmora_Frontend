/**
 * Chart formatting helpers.
 *
 * These are pure and live in a `.ts` module (rather than alongside the
 * tooltip component) so they can be regression-tested without rendering any
 * JSX.
 */

/**
 * Formats a minor-unit (poisha) amount for a chart axis.
 *
 * Axis ticks are shortened to thousands/millions so a wide axis stays
 * readable; the tooltip keeps the exact figure.
 */
export function formatAxisAmount(minor: number): string {
    const taka = minor / 100;
    const abs = Math.abs(taka);

    if (abs >= 1_000_000) return `${(taka / 1_000_000).toFixed(1)}M`;
    if (abs >= 1_000) return `${(taka / 1_000).toFixed(1)}k`;
    return String(Math.round(taka));
}

/** Formats a minor-unit (poisha) amount as an exact currency string. */
export function formatAmount(minor: number): string {
    return `৳${(minor / 100).toLocaleString('en-BD', {
        maximumFractionDigits: 2,
    })}`;
}

/** Formats a plain count for display. */
export function formatCount(value: number): string {
    return value.toLocaleString('en-BD');
}
