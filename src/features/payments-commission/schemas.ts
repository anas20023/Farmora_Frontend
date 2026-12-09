export function validateCommissionBps(bps: number): string | null {
    if (!Number.isInteger(bps) || bps < 0 || bps > 10000) {
        return 'Commission basis points must be an integer between 0 and 10,000 (0% to 100%).';
    }
    return null;
}

export function formatBpsPercent(bps: number): string {
    return `${(bps / 100).toFixed(2)}%`;
}

/**
 * Preview-only helper matching backend integer minor-unit rounding:
 * commission = round(productSubtotalMinor * rateBps / 10000).
 * Authoritative financial amounts always come from the server DTOs.
 */
export function computeCommissionPreviewMinor(
    productSubtotalMinor: number,
    rateBps: number,
): { commissionMinor: number; farmerAmountMinor: number } {
    const commissionMinor = Math.round((productSubtotalMinor * rateBps) / 10000);
    return {
        commissionMinor,
        farmerAmountMinor: Math.max(0, productSubtotalMinor - commissionMinor),
    };
}
