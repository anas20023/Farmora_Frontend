import type { Metadata } from 'next';
import { OrdersListClient } from '@/features/orders-fulfillment';

export const metadata: Metadata = {
    title: 'My Orders | Farmora Buyer',
    description: 'Track active and past agricultural orders across all 7 SRS stages.',
};

export default function BuyerOrdersPage() {
    return <OrdersListClient viewerRole="buyer" />;
}
