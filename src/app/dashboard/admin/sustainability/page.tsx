import type { Metadata } from 'next';
import { SustainabilityAnalyticsClient } from '@/features/analytics-sustainability';

export const metadata: Metadata = {
    title: 'SDG & Sustainability Indicators | Farmora Admin',
    description: 'Review sustainability and agricultural participation indicators with explicit evidence quality ratings.',
};

export default function AdminSustainabilityPage() {
    return <SustainabilityAnalyticsClient />;
}
