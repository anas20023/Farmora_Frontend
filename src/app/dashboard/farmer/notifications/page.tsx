import type { Metadata } from 'next';
import { NotificationsClient } from '@/features/notifications';

export const metadata: Metadata = {
    title: 'Notifications | Farmora Farmer',
    description: 'Receive new order, harvest readiness, listing moderation, and dispute alerts.',
};

export default function FarmerNotificationsPage() {
    return <NotificationsClient viewerRole="farmer" />;
}
