'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '@heroui/react';
import { Scale, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { createDispute } from '@/features/administration/api';
import type { DisputeRecord } from '@/features/administration/types';

interface OpenDisputeModalProps {
    isOpen: boolean;
    orderId: string;
    onClose: () => void;
    onCreated: (dispute: DisputeRecord) => void;
}

export function OpenDisputeModal({
    isOpen,
    orderId,
    onClose,
    onCreated,
}: OpenDisputeModalProps) {
    if (!isOpen) return null;

    return (
        <OpenDisputeModalBody
            key={orderId}
            orderId={orderId}
            onClose={onClose}
            onCreated={onCreated}
        />
    );
}

function OpenDisputeModalBody({
    orderId,
    onClose,
    onCreated,
}: Omit<OpenDisputeModalProps, 'isOpen'>) {
    const [reason, setReason] = useState('');
    const [description, setDescription] = useState('');
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && !isSubmitting) {
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isSubmitting, onClose]);

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const trimmedReason = reason.trim();
        const trimmedDescription = description.trim();

        if (trimmedReason.length < 5) {
            setErrorMessage(
                'Please provide a concise dispute summary (at least 5 characters).',
            );
            return;
        }
        if (trimmedDescription.length < 10) {
            setErrorMessage(
                'Please describe what happened with at least 10 characters.',
            );
            return;
        }

        setErrorMessage(null);
        setIsSubmitting(true);
        try {
            const dispute = await createDispute({
                orderId,
                reason: trimmedReason,
                description: trimmedDescription,
            });
            toast.success('Dispute opened and routed to platform mediation.');
            onCreated(dispute);
            onClose();
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : 'Unable to open dispute for this order.',
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div
            role="presentation"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !isSubmitting) {
                    onClose();
                }
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
        >
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="open-dispute-title"
                className="w-full max-w-lg rounded-lg border border-border bg-surface p-6 text-foreground shadow-xl space-y-4"
            >
                <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                        <span className="grid size-9 shrink-0 place-items-center rounded-md bg-warning/15 text-warning">
                            <Scale className="size-4" aria-hidden="true" />
                        </span>
                        <div>
                            <h2
                                id="open-dispute-title"
                                className="font-display text-lg font-bold text-foreground"
                            >
                                Open Order Dispute
                            </h2>
                            <p className="text-xs text-muted">
                                Order #{orderId.slice(0, 8)} · Escalate a delivery, quality, or fulfillment disagreement to Farmora Admin.
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={onClose}
                        aria-label="Close modal"
                        className="rounded p-1 text-muted hover:text-foreground disabled:opacity-50"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-3 text-xs">
                    <div className="space-y-1">
                        <label
                            htmlFor="dispute-reason-input"
                            className="block font-semibold text-foreground"
                        >
                            Dispute Subject *
                        </label>
                        <input
                            id="dispute-reason-input"
                            type="text"
                            maxLength={140}
                            disabled={isSubmitting}
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            placeholder="e.g. Damaged produce on delivery / Quantity mismatch"
                            className="w-full rounded border border-border bg-background px-3 py-2 text-xs text-foreground focus:border-accent focus:outline-none disabled:opacity-50"
                        />
                    </div>

                    <div className="space-y-1">
                        <label
                            htmlFor="dispute-description-input"
                            className="block font-semibold text-foreground"
                        >
                            Detailed Description *
                        </label>
                        <textarea
                            id="dispute-description-input"
                            rows={4}
                            maxLength={1500}
                            disabled={isSubmitting}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Include quantity discrepancies, condition details, or delivery timing timeline..."
                            className="w-full rounded border border-border bg-background px-3 py-2 text-xs text-foreground focus:border-accent focus:outline-none disabled:opacity-50"
                        />
                    </div>

                    {errorMessage ? (
                        <p role="alert" className="font-medium text-danger">
                            {errorMessage}
                        </p>
                    ) : null}

                    <div className="flex justify-end gap-2 pt-2">
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            isDisabled={isSubmitting}
                            onPress={onClose}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            size="sm"
                            variant="primary"
                            isDisabled={isSubmitting}
                            className="bg-accent text-accent-foreground hover:bg-accent-hover font-semibold"
                        >
                            {isSubmitting ? 'Submitting...' : 'Submit Dispute'}
                        </Button>
                    </div>
                </form>
            </section>
        </div>
    );
}
