'use client';

import { useState, type FormEvent } from 'react';
import { Button } from '@heroui/react';
import { validateReviewInput } from '@/features/reviews/schemas';
import type { SubmitReviewPayload } from '@/features/reviews/types';
import { RatingInput } from './RatingInput';

interface ReviewFormProps {
    title: string;
    subtitle?: string;
    submitLabel?: string;
    isSubmitting?: boolean;
    onCancel?: () => void;
    onSubmit: (payload: SubmitReviewPayload) => Promise<void>;
}

export function ReviewForm({
    title,
    subtitle,
    submitLabel = 'Submit Review',
    isSubmitting = false,
    onCancel,
    onSubmit,
}: ReviewFormProps) {
    const [rating, setRating] = useState<number>(5);
    const [comment, setComment] = useState('');
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        const check = validateReviewInput(rating, comment);
        if (!check.ok || !check.data) {
            setError(check.error ?? 'Invalid review input.');
            return;
        }
        setError(null);
        await onSubmit(check.data);
    };

    return (
        <form
            onSubmit={handleSubmit}
            className="rounded-lg border border-border bg-surface-secondary/30 p-4 space-y-3 text-xs"
        >
            <div>
                <p className="font-semibold text-sm text-foreground">{title}</p>
                {subtitle ? (
                    <p className="text-muted mt-0.5">{subtitle}</p>
                ) : null}
            </div>

            <RatingInput
                value={rating}
                onChange={(next) => {
                    setRating(next);
                    if (error) setError(null);
                }}
                disabled={isSubmitting}
            />

            <div className="space-y-1">
                <label className="block font-medium text-muted">
                    Review Comment (Optional)
                </label>
                <p className="text-xs text-muted">Add both languages using English || বাংলা.</p>
                <textarea
                    rows={3}
                    maxLength={1000}
                    value={comment}
                    disabled={isSubmitting}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share factual feedback on freshness, packaging, or delivery timeliness..."
                    className="w-full rounded border border-border bg-background px-3 py-2 text-xs text-foreground focus:border-accent focus:outline-none disabled:opacity-50"
                />
                <div className="flex justify-between text-[11px] text-muted">
                    <span>Max 1,000 characters</span>
                    <span>{comment.trim().length}/1000</span>
                </div>
            </div>

            {error ? (
                <p role="alert" className="text-xs font-medium text-danger">
                    {error}
                </p>
            ) : null}

            <div className="flex items-center justify-end gap-2">
                {onCancel ? (
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        isDisabled={isSubmitting}
                        onPress={onCancel}
                    >
                        Cancel
                    </Button>
                ) : null}
                <Button
                    type="submit"
                    size="sm"
                    variant="primary"
                    isDisabled={isSubmitting}
                    className="bg-accent text-accent-foreground hover:bg-accent-hover font-semibold"
                >
                    {isSubmitting ? 'Submitting...' : submitLabel}
                </Button>
            </div>
        </form>
    );
}
