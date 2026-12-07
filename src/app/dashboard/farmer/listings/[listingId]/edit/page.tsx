import type { Metadata } from 'next';
import { EditListingClient } from '@/features/marketplace';

export const metadata: Metadata = {
    title: 'Edit Listing | Farmora Farmer Console',
    description: 'Update price, allocated quantity, harvest date, and description.',
};

export default async function EditFarmerListingPage({
    params,
}: {
    params: Promise<{ listingId: string }>;
}) {
    const { listingId } = await params;
    return <EditListingClient listingId={listingId} />;
}
