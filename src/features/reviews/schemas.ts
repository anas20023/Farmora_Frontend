import type { ReviewKind, ReviewStatus, SubmitReviewPayload } from './types';

/**
 * The review moderation statuses, mirroring the backend `review_status` enum.
 *
 * Exported as a runtime list so the contract can be asserted in tests and
 * reused by the moderation filter. A frontend-only alias such as `VISIBLE`
 * must never be added here: the admin moderation queue filters on this value
 * and an unknown status makes the API return an empty page.
 */
export const REVIEW_STATUSES: readonly ReviewStatus[] = [
    'PENDING',
    'PUBLISHED',
    'HIDDEN',
    'REMOVED',
] as const;

/**
 * The fields the PUBLIC review serializer returns.
 *
 * The backend public projection deliberately omits the owning order identity
 * and the moderation state, so those keys must never be added to this list.
 */
export const PUBLIC_REVIEW_FIELDS: readonly string[] = [
    'id',
    'orderItemId',
    'listingId',
    'rating',
    'title',
    'comment',
    'authorName',
    'listingTitle',
    'createdAt',
    'updatedAt',
] as const;

export interface ReviewValidationResult {
    ok: boolean;
    error?: string;
    data?: SubmitReviewPayload;
}

export const RATING_LABELS: Record<number, string> = {
    1: 'Very Poor',
    2: 'Below Average',
    3: 'Good',
    4: 'Very Good',
    5: 'Excellent',
};

export function validateReviewInput(
    rating: number,
    comment: string,
): ReviewValidationResult {
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        return {
            ok: false,
            error: 'Please select a star rating from 1 to 5.',
        };
    }

    const sanitizedComment = comment.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
    if (sanitizedComment.length > 1000) {
        return {
            ok: false,
            error: 'Review comment must be 1,000 characters or fewer.',
        };
    }

    return {
        ok: true,
        data: {
            rating,
            ...(sanitizedComment ? { comment: sanitizedComment } : {}),
        },
    };
}

/**
 * Human readable label for a review kind.
 *
 * `kind` is optional on the wire (the backend review serializers do not emit
 * it per row), so an absent kind is labelled as a product review rather than
 * crashing the renderer.
 */
export function formatReviewKindLabel(kind?: ReviewKind): string {
    return kind === 'FARMER' ? 'Farmer Rating' : 'Product Review';
}
