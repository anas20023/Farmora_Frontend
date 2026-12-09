import type { Metadata } from 'next';
import { AdminCommissionSettingsClient } from '@/features/payments-commission';

export const metadata: Metadata = {
    title: 'Platform Settings | Farmora Admin',
    description: 'Configure platform commission basis points for future orders.',
};

export default function AdminSettingsPage() {
    return <AdminCommissionSettingsClient />;
}
