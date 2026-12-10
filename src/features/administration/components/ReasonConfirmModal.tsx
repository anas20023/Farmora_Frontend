'use client';

import { ConfirmModal, type ConfirmTone } from '@/components/common/feedback';

interface ReasonConfirmModalProps {
    isOpen: boolean;
    title: string;
    description: string;
    confirmLabel: string;
    tone?: ConfirmTone;
    reasonLabel?: string;
    reasonPlaceholder?: string;
    requireReason?: boolean;
    isSubmitting?: boolean;
    onClose: () => void;
    onConfirm: (reason: string) => Promise<void> | void;
}

/**
 * Admin-facing confirmation dialog that records a reason.
 *
 * Kept as a thin wrapper over the shared `ConfirmModal` so the admin
 * moderation surfaces and the rest of the app share one dialog implementation
 * (focus trap, Escape handling, in-flight button state).
 */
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
    return (
        <ConfirmModal
            isOpen={isOpen}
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
