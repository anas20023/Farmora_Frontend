import type { Metadata } from 'next';
import { OrdersListClient } from '@/features/orders-fulfillment';

export const metadata: Metadata = {
    title: 'Incoming Orders | Farmora Farmer',
    description: 'Accept, reject, and update preparation and packing stages for farm orders.',
};

export default function FarmerOrdersPage() {
    return <OrdersListClient viewerRole="farmer" />;
}
