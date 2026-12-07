'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '@heroui/react';
import { AlertTriangle, X } from 'lucide-react';
import { validateAdminActionReason } from '@/features/administration/schemas';

interface ReasonConfirmModalProps {
    isOpen: boolean;
    title: string;
    description: string;
    confirmLabel: string;
    tone?: 'accent' | 'danger' | 'warning';
    reasonLabel?: string;
    reasonPlaceholder?: string;
    requireReason?: boolean;
    isSubmitting?: boolean;
    onClose: () => void;
    onConfirm: (reason: string) => Promise<void> | void;
}

export function ReasonConfirmModal({
    isOpen,
    title,
    description,
    confirmLabel,
    tone = 'accent',
    reasonLabel = 'Audit Reason',
    reasonPlaceholder = 'Provide a clear reason recorded in the immutable audit log...',
    requireReason = true,
    isSubmitting = false,
    onClose,
    onConfirm,
}: ReasonConfirmModalProps) {
    if (!isOpen) return null;

    return (
        <ReasonConfirmModalBody
            key={`${title}-${confirmLabel}`}
            title={title}
            description={description}
            confirmLabel={confirmLabel}
            tone={tone}
            reasonLabel={reasonLabel}
            reasonPlaceholder={reasonPlaceholder}
            requireReason={requireReason}
            isSubmitting={isSubmitting}
            onClose={onClose}
            onConfirm={onConfirm}
        />
    );
}

function ReasonConfirmModalBody({
    title,
    description,
    confirmLabel,
    tone,
    reasonLabel,
    reasonPlaceholder,
    requireReason,
    isSubmitting,
    onClose,
    onConfirm,
}: Omit<ReasonConfirmModalProps, 'isOpen'>) {
    const [reason, setReason] = useState('');
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && !isSubmitting) {
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isSubmitting, onClose]);

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setErrorMessage(null);

        const validationError = validateAdminActionReason(reason, requireReason);
        if (validationError) {
            setErrorMessage(validationError);
            return;
        }

        await onConfirm(reason.trim());
    };

    const confirmBtnClass =
        tone === 'danger'
            ? 'bg-danger text-danger-foreground hover:opacity-90'
            : tone === 'warning'
              ? 'bg-warning text-warning-foreground hover:opacity-90'
              : 'bg-accent text-accent-foreground hover:bg-accent-hover';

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
                aria-labelledby="reason-confirm-title"
                className="w-full max-w-md rounded-lg border border-border bg-surface p-6 text-foreground shadow-xl"
            >
                <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                        <span
                            className={`grid size-9 shrink-0 place-items-center rounded-md ${
                                tone === 'danger'
                                    ? 'bg-danger/15 text-danger'
                                    : tone === 'warning'
                                      ? 'bg-warning/15 text-warning'
                                      : 'bg-accent/15 text-accent'
                            }`}
                        >
                            <AlertTriangle className="size-4" aria-hidden="true" />
                        </span>
                        <div>
                            <h2
                                id="reason-confirm-title"
                                className="font-display text-base font-bold text-foreground"
                            >
                                {title}
                            </h2>
                            <p className="mt-1 text-xs text-muted leading-relaxed">
                                {description}
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isSubmitting}
                        aria-label="Close confirmation dialog"
                        className="rounded p-1 text-muted hover:text-foreground disabled:opacity-50"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                    {errorMessage ? (
                        <div
                            role="alert"
                            className="rounded border border-danger/30 bg-danger/10 p-2.5 text-xs text-danger"
                        >
                            {errorMessage}
                        </div>
                    ) : null}

                    <div>
                        <label
                            htmlFor="admin-action-reason"
                            className="block text-xs font-semibold text-muted mb-1.5"
                        >
                            {reasonLabel}{' '}
                            {requireReason ? (
                                <span className="text-danger">*</span>
                            ) : null}
                        </label>
                        <textarea
                            id="admin-action-reason"
                            rows={3}
                            required={requireReason}
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            placeholder={reasonPlaceholder}
                            className="w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                        />
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onPress={onClose}
                            isDisabled={isSubmitting}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            size="sm"
                            isDisabled={isSubmitting}
                            className={`font-semibold ${confirmBtnClass}`}
                        >
                            {isSubmitting ? 'Submitting…' : confirmLabel}
                        </Button>
                    </div>
                </form>
            </section>
        </div>
    );
}
