import type { Metadata } from 'next';
import { DisputesAdminClient } from '@/features/administration';

export const metadata: Metadata = {
    title: 'Dispute Resolution | Farmora Admin',
    description: 'Manage and resolve customer-farmer order disputes.',
};

export default function AdminDisputesPage() {
    return <DisputesAdminClient />;
}
