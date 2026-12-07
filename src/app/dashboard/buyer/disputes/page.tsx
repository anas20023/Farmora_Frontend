import type { Metadata } from 'next';
import { DisputesParticipantClient } from '@/features/administration';

export const metadata: Metadata = {
    title: 'Order Disputes | Farmora Buyer',
    description: 'View order disputes and inspect mediation decisions.',
};

export default function BuyerDisputesPage() {
    return <DisputesParticipantClient viewerRole="buyer" />;
}
