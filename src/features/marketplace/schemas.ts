import type { ApiListingType } from '@/lib/api/contracts';
import type { FarmerListingRecord } from './types';

export function majorBdtToMinor(majorInput: string): number {
    const parsed = Number.parseFloat(majorInput);
    if (!Number.isFinite(parsed) || parsed <= 0) return 0;
    return Math.round(parsed * 100);
}

export function minorBdtToMajorInput(priceMinor: number): string {
    if (!Number.isFinite(priceMinor) || priceMinor <= 0) return '';
    return (priceMinor / 100).toFixed(2).replace(/\.00$/, '');
}

export function computeListingAvailable(
    totalAllocated: string | number,
    reservedQty: string | number,
    soldQty: string | number,
): number {
    const total = Number(totalAllocated) || 0;
    const reserved = Number(reservedQty) || 0;
    const sold = Number(soldQty) || 0;
    return Math.max(0, Math.round((total - reserved - sold) * 1000) / 1000);
}

export function validateFarmerListingInput(input: {
    cycleId: string;
    type: ApiListingType;
    quantity: string;
    unit: string;
    priceMajor: string;
    expectedHarvestDate: string;
    description: string;
    minCommittedQty?: number;
    maxHarvestedAvailableQty?: number;
}): string | null {
    if (!input.cycleId.trim()) {
        return 'Please select a crop cycle.';
    }
    const qty = Number.parseFloat(input.quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
        return 'Allocated quantity must be a positive number.';
    }
    if (
        typeof input.minCommittedQty === 'number' &&
        qty < input.minCommittedQty
    ) {
        return `Allocated quantity (${qty}) cannot be reduced below existing reserved + sold commitments (${input.minCommittedQty}).`;
    }
    if (
        input.type === 'HARVESTED' &&
        typeof input.maxHarvestedAvailableQty === 'number' &&
        qty > input.maxHarvestedAvailableQty
    ) {
        return `Allocated quantity (${qty}) exceeds confirmed remaining harvest (${input.maxHarvestedAvailableQty}).`;
    }
    if (!input.unit.trim()) {
        return 'Listing unit is required.';
    }
    const priceMinor = majorBdtToMinor(input.priceMajor);
    if (priceMinor <= 0) {
        return 'Unit price in BDT must be greater than zero.';
    }
    if (input.type === 'PREORDER' && !input.expectedHarvestDate) {
        return 'Expected harvest date is required for pre-order listings.';
    }
    if (!input.description.trim() || input.description.trim().length < 15) {
        return 'Please enter a listing description of at least 15 characters.';
    }
    return null;
}

export function isMaterialListingEdit(
    existing: FarmerListingRecord,
    next: {
        quantity: string;
        priceMinor: number;
        expectedHarvestDate: string | null;
    },
): boolean {
    return (
        Number(existing.totalAllocated) !== Number(next.quantity) ||
        existing.priceMinor !== next.priceMinor ||
        (existing.expectedHarvestDate ?? null) !==
            (next.expectedHarvestDate ?? null)
    );
}
