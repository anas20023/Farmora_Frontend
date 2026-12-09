import type { Metadata } from 'next';
import { FarmerAnalyticsClient } from '@/features/analytics-sustainability';

export const metadata: Metadata = {
    title: 'Producer Analytics | Farmora Farmer',
    description: 'Track realized sales, crop performance, weighted average prices, and confirmed harvest yields.',
};

export default function FarmerAnalyticsPage() {
    return <FarmerAnalyticsClient />;
}
