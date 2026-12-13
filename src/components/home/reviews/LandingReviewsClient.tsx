'use client';

import Marquee from 'react-fast-marquee';
import { Star } from 'lucide-react';
import { useLocale } from '@/lib/i18n';
import { localize } from '@/lib/localize';
import type { RatingSummary, ReviewRecord } from '@/features/reviews/types';

interface LandingReviewsClientProps {
    reviews: ReviewRecord[];
    summary: RatingSummary;
}

export default function LandingReviewsClient({ reviews, summary }: LandingReviewsClientProps) {
    const { locale } = useLocale();
    if (!reviews.length) return null;

    const language = locale === 'bn' ? 'bn-BD' : 'en-GB';
    const date = new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeZone: 'Asia/Dhaka' });
    const number = new Intl.NumberFormat(language);
    const showTrack = reviews.length > 1;
    const cards = reviews.map(review => {
        const created = new Date(review.createdAt);
        return (
            <figure key={review.id} className="produce-card flex flex-col gap-3 p-5 sm:p-6">
                <div className="flex items-center gap-2 text-sm font-semibold">
                    <Star aria-hidden className="size-4 fill-accent text-accent" />
                    {number.format(review.rating)} / {number.format(5)}
                    {Number.isFinite(created.getTime()) && (
                        <time className="ml-auto font-normal text-muted" dateTime={review.createdAt}>{date.format(created)}</time>
                    )}
                </div>
                <blockquote className="grow space-y-2">
                    {review.title && <p className="text-lg font-semibold">{localize(review.title, locale)}</p>}
                    {review.comment && <p className="leading-relaxed">{localize(review.comment, locale)}</p>}
                </blockquote>
                <figcaption className="border-t border-border pt-3 text-sm">
                    <div className="font-semibold">{review.authorName}</div>
                    {review.listingTitle && <div className="text-muted">{localize(review.listingTitle, locale)}</div>}
                </figcaption>
            </figure>
        );
    });

    return (
        <section id="reviews" aria-labelledby="landing-reviews-heading" className="w-full min-w-0">
            <div className="mb-7 space-y-2 px-4 text-center">
                <h2 id="landing-reviews-heading">Buyer and farmer reviews</h2>
                {summary.averageRating != null && summary.totalCount > 0 && (
                    <span className="block text-sm font-medium">
                        {summary.averageRating.toLocaleString(language, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
                        {' / '}{number.format(5)} · {number.format(summary.totalCount)} {locale === 'bn' ? 'টি রিভিউ' : summary.totalCount === 1 ? 'review' : 'reviews'}
                    </span>
                )}
            </div>
            {/* Keep one readable copy outside the marquee's repeated visual tracks. */}
            <div className={showTrack ? 'sr-only' : 'review-grid'}>{cards}</div>
            {showTrack && (
                <div aria-hidden="true">
                    <Marquee className="review-track" autoFill speed={36} gradient={false}>
                        {cards}
                    </Marquee>
                </div>
            )}
        </section>
    );
}
