import type { Metadata } from 'next';
import { FarmerRevenueClient } from '@/features/payments-commission';

export const metadata: Metadata = {
    title: 'Producer Revenue & Commission | Farmora Farmer',
    description: 'Inspect order-level gross sales, platform commission snapshots, and simulated net farmer payouts.',
};

export default function FarmerRevenuePage() {
    return <FarmerRevenueClient />;
}
