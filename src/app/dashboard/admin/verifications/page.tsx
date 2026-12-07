import type { Metadata } from 'next';
import { VerificationReviewClient } from '@/features/administration';

export const metadata: Metadata = {
    title: 'Farm & Farmer Verifications | Farmora Admin',
    description:
        'Review farmer profile and registered farm verification submissions.',
};

export default function AdminVerificationsPage() {
    return <VerificationReviewClient />;
}
