import type { Metadata } from 'next';
import { AdminDeliveriesClient } from '@/features/delivery';

export const metadata: Metadata = {
    title: 'Delivery Operations | Farmora Admin',
    description: 'Register delivery partners, assign shipments, and update delivery status milestones.',
};

export default function AdminDeliveriesPage() {
    return <AdminDeliveriesClient />;
}
