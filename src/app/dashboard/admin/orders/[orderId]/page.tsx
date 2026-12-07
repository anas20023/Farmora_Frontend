import type { Metadata } from 'next';
import { OrderDetailClient } from '@/features/orders-fulfillment';

export const metadata: Metadata = {
    title: 'Admin Order Detail | Farmora Admin',
    description: 'Inspect order audit trail and resolve customer cancellation requests.',
};

export default async function AdminOrderDetailPage({
    params,
}: {
    params: Promise<{ orderId: string }>;
}) {
    const { orderId } = await params;
    return <OrderDetailClient orderId={orderId} viewerRole="admin" />;
}
