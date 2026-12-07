import type { Metadata } from 'next';
import { ReviewsModerationClient } from '@/features/reviews';

export const metadata: Metadata = {
    title: 'Review Moderation | Farmora Admin',
    description: 'Audit customer reviews and remove policy-violating ratings with documented reasons.',
};

export default function AdminReviewsPage() {
    return <ReviewsModerationClient />;
}
