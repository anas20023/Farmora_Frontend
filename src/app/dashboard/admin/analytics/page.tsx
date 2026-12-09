import type { Metadata } from 'next';
import { AdminAnalyticsClient } from '@/features/analytics-sustainability';

export const metadata: Metadata = {
    title: 'Platform Analytics | Farmora Admin',
    description: 'Inspect platform participation, GMV, commission revenue, regional demand, and supply trends.',
};

export default function AdminAnalyticsPage() {
    return <AdminAnalyticsClient />;
}
