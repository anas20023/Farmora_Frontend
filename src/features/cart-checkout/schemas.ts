import { validatePhoneNumber } from '@/features/auth-users';
import type { CreateAddressPayload } from './types';

export function validateAddressInput(input: CreateAddressPayload): string | null {
    if (!input.recipient.trim() || input.recipient.trim().length < 2) {
        return 'Recipient name is required.';
    }
    const phoneErr = validatePhoneNumber(input.phone);
    if (phoneErr) {
        return phoneErr;
    }
    if (!input.line1.trim() || input.line1.trim().length < 5) {
        return 'Street / holding address line 1 is required.';
    }
    if (!input.city.trim()) {
        return 'City or Upazila is required.';
    }
    if (!input.district.trim()) {
        return 'District is required.';
    }
    if (!input.postalCode.trim()) {
        return 'Postal code is required.';
    }
    return null;
}

export function createIdempotencyKey(): string {
    if (
        typeof crypto !== 'undefined' &&
        typeof crypto.randomUUID === 'function'
    ) {
        return crypto.randomUUID();
    }
    return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function formatRemainingHoldTime(expiresAt: string, nowMs: number): string {
    const expiryMs = new Date(expiresAt).getTime();
    if (!Number.isFinite(expiryMs)) return 'Unknown';
    const diffSec = Math.max(0, Math.floor((expiryMs - nowMs) / 1000));
    const mins = Math.floor(diffSec / 60);
    const secs = diffSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
