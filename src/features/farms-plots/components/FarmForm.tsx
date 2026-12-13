'use client';

import { useState, type FormEvent } from 'react';
import { Button, Card } from '@heroui/react';
import { Save } from 'lucide-react';
import toast from 'react-hot-toast';
import { createFarm, updateFarm } from '@/features/farms-plots/api';
import {
    AREA_UNIT_LABELS,
    SOIL_TYPE_OPTIONS,
    toSquareMeters,
    validateFarmInput,
} from '@/features/farms-plots/schemas';
import type {
    AreaUnit,
    FarmRecord,
    MediaAsset,
} from '@/features/farms-plots/types';
import { LocationInput } from './LocationInput';
import { MediaUploader } from './MediaUploader';

interface FarmFormProps {
    initialFarm?: FarmRecord;
    onSuccess: (farm: FarmRecord) => void;
    onCancel?: () => void;
}

export function FarmForm({ initialFarm, onSuccess, onCancel }: FarmFormProps) {
    const isEditing = Boolean(initialFarm);
    const [name, setName] = useState(initialFarm?.name ?? '');
    const [location, setLocation] = useState(initialFarm?.location ?? '');
    const [area, setArea] = useState(
        initialFarm
            ? String(initialFarm.area ?? initialFarm.areaM2)
            : '',
    );
    const [areaUnit, setAreaUnit] = useState<AreaUnit>(
        initialFarm?.areaUnit ?? (initialFarm ? 'M2' : 'ACRE'),
    );
    const [soilType, setSoilType] = useState(
        initialFarm?.soilType ?? SOIL_TYPE_OPTIONS[0],
    );
    const [description, setDescription] = useState(
        initialFarm?.description ?? '',
    );
    const [images, setImages] = useState<MediaAsset[]>(
        initialFarm?.images ?? [],
    );
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const parsedArea = Number.parseFloat(area);
    const previewM2 =
        Number.isFinite(parsedArea) && parsedArea > 0
            ? toSquareMeters(parsedArea, areaUnit)
            : 0;

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setErrorMessage(null);

        const validationError = validateFarmInput({
            name,
            location,
            area,
            areaUnit,
            soilType,
            description,
        });

        if (validationError) {
            setErrorMessage(validationError);
            return;
        }

        const payload = {
            name: name.trim(),
            location: location.trim(),
            area: Number.parseFloat(area),
            areaUnit,
            soilType: soilType.trim(),
            description: description.trim(),
            imageUrls: images.map((img) => img.url).filter(Boolean),
        };

        setIsSubmitting(true);
        try {
            const saved = initialFarm
                ? await updateFarm(initialFarm.id, payload)
                : await createFarm(payload);
            toast.success(
                isEditing
                    ? 'Farm details updated.'
                    : 'Farm registered successfully.',
            );
            onSuccess(saved);
        } catch (err) {
            const msg =
                err instanceof Error ? err.message : 'Could not save farm.';
            setErrorMessage(msg);
            toast.error(msg);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Card variant="default" className="border border-border bg-surface">
            <Card.Header className="px-6 pt-6 pb-3 border-b border-border/60">
                <Card.Title className="font-display text-lg font-bold text-foreground">
                    {isEditing ? 'Edit Farm Details' : 'Register New Farm'}
                </Card.Title>
                <Card.Description className="text-xs sm:text-sm text-muted">
                    Provide accurate land dimensions, soil profile, and farm photos for verification and plot management.
                </Card.Description>
            </Card.Header>

            <Card.Content className="px-6 py-5">
                <form onSubmit={handleSubmit} className="space-y-5">
                    {errorMessage ? (
                        <div
                            role="alert"
                            className="rounded border border-danger/30 bg-danger/10 p-3 text-xs text-danger"
                        >
                            {errorMessage}
                        </div>
                    ) : null}

                    <div>
                        <label
                            htmlFor="farm-name"
                            className="block text-xs font-semibold text-muted mb-1.5"
                        >
                            Farm Name <span className="text-danger">*</span>
                        </label>
                        <input
                            id="farm-name"
                            type="text"
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="e.g. Bogura Valley Organic Estates"
                            className="w-full rounded border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                        />
                    </div>

                    <LocationInput
                        id="farm-location"
                        label="Farm Location"
                        value={location}
                        onChange={setLocation}
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                            <label
                                htmlFor="farm-area"
                                className="block text-xs font-semibold text-muted mb-1.5"
                            >
                                Approximate Area{' '}
                                <span className="text-danger">*</span>
                            </label>
                            <input
                                id="farm-area"
                                type="number"
                                step="any"
                                min="0.01"
                                required
                                value={area}
                                onChange={(e) => setArea(e.target.value)}
                                placeholder="e.g. 12.5"
                                className="w-full rounded border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                            />
                            {previewM2 > 0 ? (
                                <p className="mt-1 text-[11px] text-muted">
                                    ≈ {Math.round(previewM2).toLocaleString('en-US')} m²
                                </p>
                            ) : null}
                        </div>

                        <div>
                            <label
                                htmlFor="farm-area-unit"
                                className="block text-xs font-semibold text-muted mb-1.5"
                            >
                                Area Unit <span className="text-danger">*</span>
                            </label>
                            <select
                                id="farm-area-unit"
                                value={areaUnit}
                                onChange={(e) =>
                                    setAreaUnit(e.target.value as AreaUnit)
                                }
                                className="w-full rounded border border-border bg-background px-3 py-2.5 text-sm text-foreground focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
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

                        <div>
                            <label
                                htmlFor="farm-soil-type"
                                className="block text-xs font-semibold text-muted mb-1.5"
                            >
                                Soil Type <span className="text-danger">*</span>
                            </label>
                            <select
                                id="farm-soil-type"
                                value={soilType}
                                onChange={(e) => setSoilType(e.target.value)}
                                className="w-full rounded border border-border bg-background px-3 py-2.5 text-sm text-foreground focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                            >
                                {SOIL_TYPE_OPTIONS.map((option) => (
                                    <option key={option} value={option}>
                                        {option}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div>
                        <label
                            htmlFor="farm-description"
                            className="block text-xs font-semibold text-muted mb-1.5"
                        >
                            Farm Description{' '}
                            <span className="text-danger">*</span>
                        </label>
                        <p className="text-xs text-muted">Add both languages using English || বাংলা.</p>
                        <textarea
                            id="farm-description"
                            rows={4}
                            required
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Describe irrigation setup, topsoil quality, seasonal rotations, and storage facilities..."
                            className="w-full rounded border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                        />
                    </div>

                    <MediaUploader
                        purpose="FARM_IMAGE"
                        maxFiles={6}
                        label="Farm Photos"
                        helperText="Add photos of fields, irrigation, or storage facilities (max 6)."
                        value={images}
                        onChange={setImages}
                    />

                    <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-border/60">
                        {onCancel ? (
                            <Button
                                type="button"
                                variant="outline"
                                size="md"
                                onPress={onCancel}
                                isDisabled={isSubmitting}
                            >
                                Cancel
                            </Button>
                        ) : null}
                        <Button
                            type="submit"
                            variant="primary"
                            size="md"
                            isDisabled={isSubmitting}
                            className="bg-accent text-accent-foreground hover:bg-accent-hover font-semibold gap-2"
                        >
                            <Save className="size-4" />
                            <span>
                                {isSubmitting
                                    ? 'Saving…'
                                    : isEditing
                                      ? 'Update Farm'
                                      : 'Register Farm'}
                            </span>
                        </Button>
                    </div>
                </form>
            </Card.Content>
        </Card>
    );
}
