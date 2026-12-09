export const DELIVERY_STATUS_FILTER_OPTIONS = [
    'ALL',
    'UNASSIGNED',
    'ASSIGNED',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
    'CANCELLED',
] as const;

export function validateDeliveryPartnerInput(input: {
    name: string;
    contact: string;
}): string | null {
    if (input.name.trim().length < 2) {
        return 'Partner name must be at least 2 characters.';
    }
    if (input.contact.trim().length < 5) {
        return 'Partner contact info must be at least 5 characters.';
    }
    return null;
}
