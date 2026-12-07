import type { Metadata } from 'next';
import { DisputesParticipantClient } from '@/features/administration';

export const metadata: Metadata = {
    title: 'Order Disputes | Farmora Farmer',
    description: 'Monitor order disputes and view administrative resolutions.',
};

export default function FarmerDisputesPage() {
    return <DisputesParticipantClient viewerRole="farmer" />;
}
