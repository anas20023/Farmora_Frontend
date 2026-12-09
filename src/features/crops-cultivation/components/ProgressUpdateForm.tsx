'use client';

import { useState, type FormEvent } from 'react';
import { Button, Card } from '@heroui/react';
import { Eye, EyeOff, PlusCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { MediaUploader, type MediaAsset } from '@/features/farms-plots';
import { addCropCycleProgress } from '@/features/crops-cultivation/api';
import {
    getAllowedNextStages,
    validateProgressEventInput,
} from '@/features/crops-cultivation/schemas';
import type {
    CultivationEvent,
    CultivationStage,
} from '@/features/crops-cultivation/types';

interface ProgressUpdateFormProps {
    cycleId: string;
    currentStage: CultivationStage;
    onAdded: (event: CultivationEvent) => void;
}

export function ProgressUpdateForm({
    cycleId,
    currentStage,
    onAdded,
}: ProgressUpdateFormProps) {
    const allowedStages = getAllowedNextStages(currentStage);
    const [stage, setStage] = useState<CultivationStage>(currentStage);
    const [occurredAt, setOccurredAt] = useState(
        () => new Date().toISOString().slice(0, 10),
    );
    const [notes, setNotes] = useState('');
    const [publicVisible, setPublicVisible] = useState(true);
    const [images, setImages] = useState<MediaAsset[]>([]);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setErrorMessage(null);

        const validationError = validateProgressEventInput({
            currentStage,
            nextStage: stage,
            notes,
            occurredAt,
        });

        if (validationError) {
            setErrorMessage(validationError);
            return;
        }

        setIsSubmitting(true);
        try {
            const created = await addCropCycleProgress(cycleId, {
                stage,
                notes: notes.trim(),
                occurredAt,
                imageIds: images.map((img) => img.mediaId),
                imageUrls: images.map((img) => img.url).filter(Boolean),
                publicVisible,
            });
            toast.success('Cultivation progress logged.');
            setNotes('');
            setImages([]);
            onAdded(created);
        } catch (err) {
            const msg =
                err instanceof Error
                    ? err.message
                    : 'Unable to log progress update.';
            setErrorMessage(msg);
            toast.error(msg);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Card variant="default" className="border border-border bg-surface">
            <Card.Header className="px-6 pt-6 pb-3 border-b border-border/60">
                <Card.Title className="font-display text-base font-bold text-foreground">
                    Log Cultivation Progress Update
                </Card.Title>
                <Card.Description className="text-xs text-muted">
                    Append a same-stage note or advance forward to a subsequent SRS cultivation stage. Backward stage changes are prohibited.
                </Card.Description>
            </Card.Header>

            <Card.Content className="px-6 py-5">
                <form onSubmit={handleSubmit} className="space-y-4">
                    {errorMessage ? (
                        <div
                            role="alert"
                            className="rounded border border-danger/30 bg-danger/10 p-3 text-xs text-danger"
                        >
                            {errorMessage}
                        </div>
                    ) : null}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label
                                htmlFor="progress-stage"
                                className="block text-xs font-semibold text-muted mb-1.5"
                            >
                                Target Stage <span className="text-danger">*</span>
                            </label>
                            <select
                                id="progress-stage"
                                value={stage}
                                onChange={(e) =>
                                    setStage(e.target.value as CultivationStage)
                                }
                                className="w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                            >
                                {allowedStages.map((opt) => (
                                    <option key={opt.key} value={opt.key}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label
                                htmlFor="progress-date"
                                className="block text-xs font-semibold text-muted mb-1.5"
                            >
                                Observation Date{' '}
                                <span className="text-danger">*</span>
                            </label>
                            <input
                                id="progress-date"
                                type="date"
                                required
                                value={occurredAt}
                                onChange={(e) => setOccurredAt(e.target.value)}
                                className="w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                            />
                        </div>
                    </div>

                    <div>
                        <label
                            htmlFor="progress-notes"
                            className="block text-xs font-semibold text-muted mb-1.5"
                        >
                            Field Observation & Notes{' '}
                            <span className="text-danger">*</span>
                        </label>
                        <textarea
                            id="progress-notes"
                            rows={3}
                            required
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="Record canopy height, irrigation schedule, flowering density, or pest inspection..."
                            className="w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                        />
                    </div>

                    <MediaUploader
                        purpose="CROP_PROGRESS"
                        maxFiles={4}
                        label="Progress Photos"
                        helperText="Upload field photos illustrating current crop growth (max 4)."
                        value={images}
                        onChange={setImages}
                    />

                    <label className="flex items-start gap-2.5 rounded-md border border-border/70 bg-surface-secondary/40 p-3 text-xs cursor-pointer">
                        <input
                            type="checkbox"
                            checked={publicVisible}
                            onChange={(e) => setPublicVisible(e.target.checked)}
                            className="mt-0.5 size-4 rounded border-border accent-accent"
                        />
                        <div className="space-y-0.5">
                            <span className="font-semibold text-foreground inline-flex items-center gap-1.5">
                                {publicVisible ? (
                                    <Eye className="size-3.5 text-accent" />
                                ) : (
                                    <EyeOff className="size-3.5 text-muted" />
                                )}
                                Make this update visible on public marketplace listings
                            </span>
                            <p className="text-[11px] text-muted">
                                Uncheck to keep internal field notes private to your farm dashboard.
                            </p>
                        </div>
                    </label>

                    <div className="flex justify-end pt-2">
                        <Button
                            type="submit"
                            variant="primary"
                            size="sm"
                            isDisabled={isSubmitting}
                            className="bg-accent text-accent-foreground hover:bg-accent-hover font-semibold gap-1.5"
                        >
                            <PlusCircle className="size-4" />
                            <span>
                                {isSubmitting
                                    ? 'Saving Update…'
                                    : 'Append Progress Event'}
                            </span>
                        </Button>
                    </div>
                </form>
            </Card.Content>
        </Card>
    );
}
