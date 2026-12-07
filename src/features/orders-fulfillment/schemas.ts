import type { OrderStatus } from '@/lib/api/contracts';

export const SRS_ORDER_STAGES: ReadonlyArray<{
    key: OrderStatus;
    label: string;
}> = [
    { key: 'PLACED', label: 'Order Placed' },
    { key: 'CONFIRMED', label: 'Confirmed' },
    { key: 'PREPARING', label: 'Preparing' },
    { key: 'HARVESTED', label: 'Harvested' },
    { key: 'PACKED', label: 'Packed' },
    { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
    { key: 'DELIVERED', label: 'Delivered' },
];

export function getOrderStageIndex(status: OrderStatus): number {
    return SRS_ORDER_STAGES.findIndex((s) => s.key === status);
}

export function canRequestCustomerCancellation(status: OrderStatus): boolean {
    return (
        status === 'PLACED' ||
        status === 'CONFIRMED' ||
        status === 'PREPARING' ||
        status === 'HARVESTED'
    );
}
