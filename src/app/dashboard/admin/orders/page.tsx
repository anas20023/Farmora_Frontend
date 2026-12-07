import type { Metadata } from 'next';
import { OrdersListClient } from '@/features/orders-fulfillment';

export const metadata: Metadata = {
    title: 'Order Oversight | Farmora Admin',
    description: 'Monitor platform orders, shortage exceptions, and cancellation requests.',
};

export default function AdminOrdersPage() {
    return <OrdersListClient viewerRole="admin" />;
}
