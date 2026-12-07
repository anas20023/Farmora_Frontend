import type { ReviewKind, SubmitReviewPayload } from './types';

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

export function formatReviewKindLabel(kind: ReviewKind): string {
    return kind === 'FARMER' ? 'Farmer Rating' : 'Product Review';
}
