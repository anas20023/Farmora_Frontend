import type { Metadata } from 'next';
import { CustomerAnalyticsClient } from '@/features/analytics-sustainability';

export const metadata: Metadata = {
    title: 'Spending Analytics | Farmora Buyer',
    description: 'Analyze realized purchase spending and top verified farms and crop categories.',
};

export default function BuyerAnalyticsPage() {
    return <CustomerAnalyticsClient />;
}
