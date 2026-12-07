import type { Metadata } from 'next';
import { ListingModerationClient } from '@/features/administration';

export const metadata: Metadata = {
    title: 'Listing Moderation | Farmora Admin',
    description:
        'Approve, reject, suspend, or soft-remove farmer crop listings.',
};

export default function AdminListingsModerationPage() {
    return <ListingModerationClient />;
}
