import type { Metadata } from 'next';
import { NotificationsClient } from '@/features/notifications';

export const metadata: Metadata = {
    title: 'Notifications | Farmora Buyer',
    description: 'Track order lifecycle, simulated payment, delivery, and review notifications.',
};

export default function BuyerNotificationsPage() {
    return <NotificationsClient viewerRole="buyer" />;
}
