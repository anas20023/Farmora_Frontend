import type { Metadata } from 'next';
import { NotificationsClient } from '@/features/notifications';

export const metadata: Metadata = {
    title: 'Notifications | Farmora Admin',
    description: 'Monitor platform cancellation, verification, moderation, and dispute alerts.',
};

export default function AdminNotificationsPage() {
    return <NotificationsClient viewerRole="admin" />;
}
