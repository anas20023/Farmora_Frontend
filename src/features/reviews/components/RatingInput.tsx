'use client';

import { useState } from 'react';
import { Star } from 'lucide-react';
import { RATING_LABELS } from '@/features/reviews/schemas';

interface RatingInputProps {
    value: number;
    onChange: (rating: number) => void;
    label?: string;
    disabled?: boolean;
}

export function RatingInput({
    value,
    onChange,
    label = 'Rating',
    disabled = false,
}: RatingInputProps) {
    const [hoverValue, setHoverValue] = useState<number | null>(null);
    const displayValue = hoverValue ?? value;

    return (
        <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-foreground">{label}</span>
                <span className="text-muted">
                    {displayValue >= 1 && displayValue <= 5
                        ? `${displayValue}/5 · ${RATING_LABELS[displayValue]}`
                        : 'Select a rating'}
                </span>
            </div>
            <div
                role="radiogroup"
                aria-label={label}
                className="inline-flex items-center gap-1"
            >
                {[1, 2, 3, 4, 5].map((star) => {
                    const filled = star <= displayValue;
                    const checked = star === value;
                    return (
                        <button
                            key={star}
                            type="button"
                            role="radio"
                            aria-checked={checked}
                            aria-label={`${star} star${star === 1 ? '' : 's'} — ${RATING_LABELS[star]}`}
                            disabled={disabled}
                            onMouseEnter={() => {
                                if (!disabled) setHoverValue(star);
                            }}
                            onMouseLeave={() => setHoverValue(null)}
                            onClick={() => onChange(star)}
                            onKeyDown={(e) => {
                                if (disabled) return;
                                if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
                                    e.preventDefault();
                                    onChange(Math.min(5, (value || 0) + 1));
                                } else if (
                                    e.key === 'ArrowLeft' ||
                                    e.key === 'ArrowDown'
                                ) {
                                    e.preventDefault();
                                    onChange(Math.max(1, (value || 2) - 1));
                                }
                            }}
                            className="rounded p-1 transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:opacity-50"
                        >
                            <Star
                                className={`size-5 ${
                                    filled
                                        ? 'fill-amber-500 text-amber-500'
                                        : 'text-muted/50'
                                }`}
                                aria-hidden="true"
                            />
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
