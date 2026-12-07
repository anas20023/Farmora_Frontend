import type { Metadata } from 'next';
import { NewListingClient } from '@/features/marketplace';

export const metadata: Metadata = {
    title: 'Create Listing | Farmora Farmer Console',
    description: 'Publish a harvested or pre-order crop listing from an active cycle.',
};

export default function NewFarmerListingPage() {
    return <NewListingClient />;
}
