'use client';

import { useState, type FormEvent } from 'react';
import { Button, Card } from '@heroui/react';
import { Save } from 'lucide-react';
import toast from 'react-hot-toast';
import { createFarmPlot, updatePlot } from '@/features/farms-plots/api';
import { MediaUploader } from './MediaUploader';
import type { MediaAsset } from '@/features/farms-plots/types';
import {
    AREA_UNIT_LABELS,
    PLOT_STATUS_OPTIONS,
    formatAreaM2,
    toSquareMeters,
    validatePlotInput,
} from '@/features/farms-plots/schemas';
import type {
    AreaUnit,
    PlotRecord,
    PlotStatus,
} from '@/features/farms-plots/types';

interface PlotFormProps {
    farmId: string;
    remainingAreaM2: number;
    initialPlot?: PlotRecord;
    onSuccess: (plot: PlotRecord) => void;
    onCancel?: () => void;
}

export function PlotForm({
    farmId,
    remainingAreaM2,
    initialPlot,
    onSuccess,
    onCancel,
}: PlotFormProps) {
    const isEditing = Boolean(initialPlot);
    const [code, setCode] = useState(initialPlot?.code ?? '');
    const [area, setArea] = useState(
        initialPlot
            ? String(initialPlot.area ?? initialPlot.areaM2)
            : '',
    );
    const [areaUnit, setAreaUnit] = useState<AreaUnit>(
        initialPlot?.areaUnit ?? (initialPlot ? 'M2' : 'DECIMAL'),
    );
    const [status, setStatus] = useState<PlotStatus>(
        initialPlot?.status ?? 'IDLE',
    );
    const [images, setImages] = useState<MediaAsset[]>(initialPlot?.images ?? []);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const maxAvailableM2 = initialPlot
        ? remainingAreaM2 + initialPlot.areaM2
        : remainingAreaM2;

    const parsedArea = Number.parseFloat(area);
    const previewM2 =
        Number.isFinite(parsedArea) && parsedArea > 0
            ? toSquareMeters(parsedArea, areaUnit)
            : 0;

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setErrorMessage(null);

        const validationError = validatePlotInput({
            code,
            area,
            areaUnit,
            maxAvailableM2,
        });

        if (validationError) {
            setErrorMessage(validationError);
            return;
        }

        setIsSubmitting(true);
        try {
            const saved = initialPlot
                ? await updatePlot(initialPlot.id, {
                      code: code.trim(),
                      area: Number.parseFloat(area),
                      areaUnit,
                      status,
                      imageUrls: images.map((image) => image.url).filter(Boolean),
                  })
                : await createFarmPlot(farmId, {
                      code: code.trim(),
                      area: Number.parseFloat(area),
                      areaUnit,
                      imageUrls: images.map((image) => image.url).filter(Boolean),
                  });
            toast.success(
                isEditing ? 'Plot updated.' : `Plot ${saved.code} created.`,
            );
            onSuccess(saved);
        } catch (err) {
            const msg =
                err instanceof Error ? err.message : 'Unable to save plot.';
            setErrorMessage(msg);
            toast.error(msg);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Card variant="default" className="border border-border bg-surface">
            <Card.Header className="px-5 pt-5 pb-3 border-b border-border/60">
                <Card.Title className="font-display text-base font-bold text-foreground">
                    {isEditing ? `Edit Plot ${initialPlot?.code}` : 'Add New Plot'}
                </Card.Title>
                <Card.Description className="text-xs text-muted">
                    Available farm capacity for this plot:{' '}
                    <span className="font-semibold text-foreground">
                        {formatAreaM2(maxAvailableM2)}
                    </span>
                </Card.Description>
            </Card.Header>

            <Card.Content className="px-5 py-4">
                <form onSubmit={handleSubmit} className="space-y-4">
                    {errorMessage ? (
                        <div
                            role="alert"
                            className="rounded border border-danger/30 bg-danger/10 p-3 text-xs text-danger"
                        >
                            {errorMessage}
                        </div>
                    ) : null}

                    <MediaUploader
                        purpose="FARM_IMAGE"
                        maxFiles={4}
                        label="Plot Photos"
                        helperText="Add photos of this plot (max 4)."
                        value={images}
                        onChange={setImages}
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                            <label
                                htmlFor="plot-code"
                                className="block text-xs font-semibold text-muted mb-1.5"
                            >
                                Plot ID / Code{' '}
                                <span className="text-danger">*</span>
                            </label>
                            <input
                                id="plot-code"
                                type="text"
                                required
                                value={code}
                                onChange={(e) => setCode(e.target.value)}
                                placeholder="e.g. Plot-A1"
                                className="w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="plot-area"
                                className="block text-xs font-semibold text-muted mb-1.5"
                            >
                                Plot Area <span className="text-danger">*</span>
                            </label>
                            <input
                                id="plot-area"
                                type="number"
                                step="any"
                                min="0.01"
                                required
                                value={area}
                                onChange={(e) => setArea(e.target.value)}
                                placeholder="e.g. 50"
                                className="w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                            />
                            {previewM2 > 0 ? (
                                <p className="mt-1 text-[11px] text-muted">
                                    ≈ {Math.round(previewM2).toLocaleString('en-US')} m²
                                </p>
                            ) : null}
                        </div>

                        <div>
                            <label
                                htmlFor="plot-unit"
                                className="block text-xs font-semibold text-muted mb-1.5"
                            >
                                Area Unit <span className="text-danger">*</span>
                            </label>
                            <select
                                id="plot-unit"
                                value={areaUnit}
                                onChange={(e) =>
                                    setAreaUnit(e.target.value as AreaUnit)
                                }
                                className="w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                            >
                                {(
                                    Object.entries(AREA_UNIT_LABELS) as Array<
                                        [AreaUnit, string]
                                    >
                                ).map(([unit, label]) => (
                                    <option key={unit} value={unit}>
                                        {label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {isEditing ? (
                        <div>
                            <label
                                htmlFor="plot-status"
                                className="block text-xs font-semibold text-muted mb-1.5"
                            >
                                Operational Status
                            </label>
                            <select
                                id="plot-status"
                                value={status}
                                onChange={(e) =>
                                    setStatus(e.target.value as PlotStatus)
                                }
                                className="w-full sm:max-w-xs rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                            >
                                {PLOT_STATUS_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    ) : null}

                    <div className="flex justify-end gap-2 pt-2">
                        {onCancel ? (
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onPress={onCancel}
                                isDisabled={isSubmitting}
                            >
                                Cancel
                            </Button>
                        ) : null}
                        <Button
                            type="submit"
                            variant="primary"
                            size="sm"
                            isDisabled={isSubmitting}
                            className="bg-accent text-accent-foreground hover:bg-accent-hover font-semibold gap-1.5"
                        >
                            <Save className="size-3.5" />
                            <span>
                                {isSubmitting
                                    ? 'Saving…'
                                    : isEditing
                                      ? 'Update Plot'
                                      : 'Create Plot'}
                            </span>
                        </Button>
                    </div>
                </form>
            </Card.Content>
        </Card>
    );
}
