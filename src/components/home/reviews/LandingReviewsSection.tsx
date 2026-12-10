import { getLandingReviewsData } from '@/lib/landing-reviews-data';
import LandingReviewsClient from '@/components/home/reviews/LandingReviewsClient';

/**
 * Server Component representing the Farmora landing-page reviews section.
 *
 * Fetches PUBLISHED reviews from the backend's public endpoint. Unapproved
 * reviews are filtered server-side by the backend, so this section can only
 * ever render moderated, publicly readable reviews.
 */
export default async function LandingReviewsSection() {
    const { reviews, summary } = await getLandingReviewsData();

    return <LandingReviewsClient reviews={reviews} summary={summary} />;
}

export { LandingReviewsSection };
