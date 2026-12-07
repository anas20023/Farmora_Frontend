import type { Metadata } from 'next';
import { PublicListingDetailClient } from '@/features/marketplace';

export const metadata: Metadata = {
    title: 'Crop Listing Details | Farmora Marketplace',
    description:
        'Inspect crop specifications, farm origin, public cultivation updates, available stock, and verified buyer reviews.',
};

export default async function MarketplaceListingDetailPage({
    params,
}: {
    params: Promise<{ listingId: string }>;
}) {
    const { listingId } = await params;
    return <PublicListingDetailClient listingId={listingId} />;
}
