import type { Metadata } from 'next';
import { FarmerListingsClient } from '@/features/marketplace';

export const metadata: Metadata = {
    title: 'My Listings | Farmora Farmer Console',
    description:
        'Manage harvested and pre-order crop listings, stock allocations, and moderation submissions.',
};

export default function FarmerListingsPage() {
    return <FarmerListingsClient />;
}
