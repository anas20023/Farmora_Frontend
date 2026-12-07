import type { Metadata } from 'next';
import { OrderDetailClient } from '@/features/orders-fulfillment';

export const metadata: Metadata = {
    title: 'Fulfill Order | Farmora Farmer',
    description: 'Manage order acceptance, harvest readiness, and packing status.',
};

export default async function FarmerOrderDetailPage({
    params,
}: {
    params: Promise<{ orderId: string }>;
}) {
    const { orderId } = await params;
    return <OrderDetailClient orderId={orderId} viewerRole="farmer" />;
}
