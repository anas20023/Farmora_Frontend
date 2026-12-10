'use client';

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { AlertTriangle, Loader2, X } from 'lucide-react';

export type ConfirmTone = 'accent' | 'danger' | 'warning';

export interface ConfirmModalProps {
    isOpen: boolean;
    title: string;
    description: React.ReactNode;
    confirmLabel: string;
    cancelLabel?: string;
    tone?: ConfirmTone;
    /**
     * When provided, the dialog renders a required free-text reason field and
     * hands the trimmed text to `onConfirm`.
     */
    reasonLabel?: string;
    reasonPlaceholder?: string;
    requireReason?: boolean;
    isSubmitting?: boolean;
    onClose: () => void;
    onConfirm: (reason: string) => Promise<void> | void;
}

/**
 * Shared confirmation dialog.
 *
 * Covers the two shapes the app needs: a plain "are you sure?" confirmation
 * and a confirmation that must record a written reason (audit trail). Focus is
 * trapped inside the dialog, Escape and backdrop clicks dismiss it, and the
 * confirm button is disabled while the action is in flight so a slow request
 * cannot be double-submitted.
 */
export function ConfirmModal({
    isOpen,
    title,
    description,
    confirmLabel,
    cancelLabel = 'Cancel',
    tone = 'accent',
    reasonLabel = 'Reason',
    reasonPlaceholder = 'Explain why...',
    requireReason = false,
    isSubmitting = false,
    onClose,
    onConfirm,
}: ConfirmModalProps) {
    const titleId = useId();
    const descriptionId = useId();
    const reasonId = useId();
    const dialogRef = useRef<HTMLElement | null>(null);
    const [reason, setReason] = useState('');
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    useEffect(() => {
        if (!isOpen) return;

        const previouslyFocused = document.activeElement as HTMLElement | null;
        const node = dialogRef.current;
        node?.querySelector<HTMLElement>(
            'button, [href], input, textarea, select, [tabindex]:not([tabindex="-1"])',
        )?.focus();

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && !isSubmitting) {
                event.preventDefault();
                setReason('');
                setErrorMessage(null);
                onClose();
                return;
            }

            if (event.key !== 'Tab' || !node) return;

            const focusable = Array.from(
                node.querySelectorAll<HTMLElement>(
                    'button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
                ),
            ).filter((el) => el.offsetParent !== null);

            if (focusable.length === 0) return;

            const first = focusable[0];
            const last = focusable[focusable.length - 1];

            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        };

        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('keydown', handleKeyDown);
            previouslyFocused?.focus?.();
        };
    }, [isOpen, isSubmitting, onClose]);

    if (!isOpen) return null;

    const handleClose = () => {
        // Reset transient state on close so a stale reason or validation error
        // never leaks into the next confirmation.
        setReason('');
        setErrorMessage(null);
        onClose();
    };

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setErrorMessage(null);

        const trimmed = reason.trim();
        if (requireReason && trimmed.length === 0) {
            setErrorMessage('A reason is required to continue.');
            return;
        }

        await onConfirm(trimmed);
    };

    const confirmBtnClass =
        tone === 'danger'
            ? 'bg-danger text-danger-foreground hover:opacity-90'
            : tone === 'warning'
              ? 'bg-warning text-warning-foreground hover:opacity-90'
              : 'bg-accent text-accent-foreground hover:bg-accent-hover';

    const iconClass =
        tone === 'danger'
            ? 'bg-danger/15 text-danger'
            : tone === 'warning'
              ? 'bg-warning/15 text-warning'
              : 'bg-accent/15 text-accent';

    return (
        <div
            role="presentation"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !isSubmitting) {
                    handleClose();
                }
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
        >
            <section
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                aria-describedby={descriptionId}
                className="w-full max-w-md rounded-lg border border-border bg-surface p-6 text-foreground shadow-xl"
            >
                <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                        <span
                            className={`grid size-9 shrink-0 place-items-center rounded-md ${iconClass}`}
                        >
                            <AlertTriangle className="size-4" aria-hidden="true" />
                        </span>
                        <div>
                            <h2
                                id={titleId}
                                className="font-display text-base font-bold text-foreground"
                            >
                                {title}
                            </h2>
                            <div
                                id={descriptionId}
                                className="mt-1 text-xs text-muted leading-relaxed"
                            >
                                {description}
                            </div>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={handleClose}
                        disabled={isSubmitting}
                        aria-label="Close confirmation dialog"
                        className="rounded p-1 text-muted hover:text-foreground disabled:opacity-50 cursor-pointer"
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

                    {reasonLabel ? (
                        <div>
                            <label
                                htmlFor={reasonId}
                                className="block text-xs font-semibold text-muted mb-1.5"
                            >
                                {reasonLabel}{' '}
                                {requireReason ? (
                                    <span className="text-danger">*</span>
                                ) : null}
                            </label>
                            <textarea
                                id={reasonId}
                                rows={3}
                                required={requireReason}
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                                placeholder={reasonPlaceholder}
                                className="w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                            />
                        </div>
                    ) : null}

                    <div className="flex justify-end gap-2 pt-2">
                        <button
                            type="button"
                            onClick={handleClose}
                            disabled={isSubmitting}
                            className="rounded border border-border px-3 py-1.5 text-xs font-semibold text-muted hover:text-foreground hover:bg-surface-secondary disabled:opacity-50 cursor-pointer"
                        >
                            {cancelLabel}
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className={`inline-flex items-center gap-2 rounded px-3 py-1.5 text-xs font-semibold disabled:opacity-60 cursor-pointer ${confirmBtnClass}`}
                        >
                            {isSubmitting ? (
                                <Loader2 className="size-3.5 animate-spin" />
                            ) : null}
                            <span>
                                {isSubmitting ? 'Working…' : confirmLabel}
                            </span>
                        </button>
                    </div>
                </form>
            </section>
        </div>
    );
}
