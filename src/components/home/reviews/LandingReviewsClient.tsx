import { Star } from 'lucide-react';
import type {
    RatingSummary,
    ReviewRecord,
} from '@/features/reviews/types';

interface LandingReviewsClientProps {
    reviews: ReviewRecord[];
    summary: RatingSummary;
}

function formatDate(value: string): string {
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return '';
    return parsed.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
}

/**
 * Landing-page testimonials.
 *
 * Only PUBLISHED reviews reach this component — the backend's public
 * endpoint enforces that — and the public payload carries no order identity,
 * so nothing here can expose an order reference.
 */
export default function LandingReviewsClient({
    reviews,
    summary,
}: LandingReviewsClientProps) {
    if (reviews.length === 0) {
        return null;
    }

    const average =
        summary.averageRating !== null && summary.averageRating !== undefined
            ? summary.averageRating
            : null;

    return (
        <section
            id="reviews"
            aria-labelledby="landing-reviews-heading"
            className="relative w-full bg-background py-16 sm:py-24"
        >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="mb-12 flex flex-col items-center text-center">
                    <span className="text-xs font-semibold text-muted">
                        VERIFIED BUYER &amp; FARMER REVIEWS
                    </span>

                    <h2
                        id="landing-reviews-heading"
                        className="mt-3 font-display text-2xl sm:text-3xl font-bold text-foreground"
                    >
                        What the Farmora Community Says
                    </h2>

                    {average !== null && summary.totalCount > 0 ? (
                        <div className="mt-4 flex items-center gap-2">
                            <div
                                className="flex items-center gap-0.5"
                                aria-hidden="true"
                            >
                                {Array.from({ length: 5 }).map((_, index) => (
                                    <Star
                                        key={index}
                                        className={
                                            index < Math.round(average)
                                                ? 'size-4 fill-accent text-accent'
                                                : 'size-4 text-muted/40'
                                        }
                                    />
                                ))}
                            </div>
                            <span className="text-sm font-semibold text-foreground">
                                {average.toFixed(1)}
                            </span>
                            <span className="text-sm text-muted">
                                from {summary.totalCount} published review
                                {summary.totalCount === 1 ? '' : 's'}
                            </span>
                        </div>
                    ) : null}
                </div>

                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {reviews.map((review) => (
                        <figure
                            key={review.id}
                            className="flex h-full flex-col rounded border border-rule bg-surface-secondary/70 p-6"
                        >
                            <div
                                className="flex items-center gap-0.5"
                                aria-label={`${review.rating} out of 5 stars`}
                            >
                                {Array.from({ length: 5 }).map((_, index) => (
                                    <Star
                                        key={index}
                                        aria-hidden="true"
                                        className={
                                            index < Math.round(review.rating)
                                                ? 'size-4 fill-accent text-accent'
                                                : 'size-4 text-muted/40'
                                        }
                                    />
                                ))}
                            </div>

                            {review.title ? (
                                <blockquote className="mt-4 font-display text-base font-semibold text-foreground">
                                    {review.title}
                                </blockquote>
                            ) : null}

                            {review.comment ? (
                                <blockquote className="mt-2 flex-1 text-sm leading-relaxed text-muted">
                                    {review.comment}
                                </blockquote>
                            ) : (
                                <div className="flex-1" />
                            )}

                            <figcaption className="mt-5 flex items-center justify-between gap-3 border-t border-rule pt-4 text-xs text-muted">
                                <span className="font-semibold text-foreground">
                                    {review.authorName}
                                </span>
                                {review.listingTitle ? (
                                    <span className="truncate">
                                        {review.listingTitle}
                                    </span>
                                ) : null}
                                <span>{formatDate(review.createdAt)}</span>
                            </figcaption>
                        </figure>
                    ))}
                </div>
            </div>
        </section>
    );
}
