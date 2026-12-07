import type { Metadata } from 'next';
import { OrderDetailClient } from '@/features/orders-fulfillment';

export const metadata: Metadata = {
    title: 'Order Tracking | Farmora Buyer',
    description: 'Inspect order status timeline, delivery snapshot, and cancellation status.',
};

export default async function BuyerOrderDetailPage({
    params,
}: {
    params: Promise<{ orderId: string }>;
}) {
    const { orderId } = await params;
    return <OrderDetailClient orderId={orderId} viewerRole="buyer" />;
}
