import type { Metadata } from 'next';
import { MyReviewsClient } from '@/features/reviews';

export const metadata: Metadata = {
    title: 'My Reviews | Farmora Buyer',
    description: 'View farmer ratings and product reviews submitted on your delivered orders.',
};

export default function BuyerReviewsPage() {
    return <MyReviewsClient />;
}
