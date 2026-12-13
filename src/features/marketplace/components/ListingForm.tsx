'use client';

import { useState, type FormEvent } from 'react';
import { Button, Card } from '@heroui/react';
import { AlertCircle, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import { MediaUploader, type MediaAsset } from '@/features/farms-plots';
import type { CropCycleRecord } from '@/features/crops-cultivation';
import type { ApiListingType } from '@/lib/api/contracts';
import {
    createFarmerListing,
    updateFarmerListing,
} from '@/features/marketplace/api';
import {
    isMaterialListingEdit,
    majorBdtToMinor,
    minorBdtToMajorInput,
    validateFarmerListingInput,
} from '@/features/marketplace/schemas';
import type { FarmerListingRecord } from '@/features/marketplace/types';

interface ListingFormProps {
    cycles: CropCycleRecord[];
    initialListing?: FarmerListingRecord;
    onSuccess: (listing: FarmerListingRecord) => void;
    onCancel?: () => void;
}

export function ListingForm({
    cycles,
    initialListing,
    onSuccess,
    onCancel,
}: ListingFormProps) {
    const isEditing = Boolean(initialListing);

    const [cycleId, setCycleId] = useState(
        initialListing?.cycleId ?? cycles[0]?.id ?? '',
    );
    const selectedCycle = cycles.find((c) => c.id === cycleId);

    const defaultUnit =
        initialListing?.unit ??
        selectedCycle?.harvestRecord?.unit ??
        selectedCycle?.reservedUnit ??
        'kg';

    const [type, setType] = useState<ApiListingType>(
        initialListing?.type ??
            (selectedCycle?.harvestRecord ? 'HARVESTED' : 'PREORDER'),
    );
    const [quantity, setQuantity] = useState(
        initialListing?.totalAllocated ?? '',
    );
    const [unit, setUnit] = useState(defaultUnit);
    const [priceMajor, setPriceMajor] = useState(
        initialListing ? minorBdtToMajorInput(initialListing.priceMinor) : '',
    );
    const [expectedHarvestDate, setExpectedHarvestDate] = useState(
        initialListing?.expectedHarvestDate ??
            selectedCycle?.expectedHarvestDate ??
            '',
    );
    const [description, setDescription] = useState(
        initialListing?.description ?? '',
    );
    const [images, setImages] = useState<MediaAsset[]>(
        initialListing?.images ?? [],
    );
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const minCommittedQty = initialListing
        ? (Number(initialListing.reservedQty) || 0) +
          (Number(initialListing.soldQty) || 0)
        : 0;

    const handleCycleChange = (nextCycleId: string) => {
        setCycleId(nextCycleId);
        const match = cycles.find((c) => c.id === nextCycleId);
        if (match) {
            setUnit(match.harvestRecord?.unit ?? match.reservedUnit ?? 'kg');
            setExpectedHarvestDate(match.expectedHarvestDate);
            setType(match.harvestRecord ? 'HARVESTED' : 'PREORDER');
        }
    };

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setErrorMessage(null);

        const maxHarvestedAvailableQty =
            type === 'HARVESTED' && selectedCycle?.harvestRecord
                ? Number.parseFloat(selectedCycle.harvestRecord.actualQuantity)
                : undefined;

        const validationError = validateFarmerListingInput({
            cycleId,
            type,
            quantity,
            unit,
            priceMajor,
            expectedHarvestDate,
            description,
            minCommittedQty: isEditing ? minCommittedQty : undefined,
            maxHarvestedAvailableQty: Number.isFinite(maxHarvestedAvailableQty)
                ? maxHarvestedAvailableQty
                : undefined,
        });

        if (validationError) {
            setErrorMessage(validationError);
            return;
        }

        const priceMinor = majorBdtToMinor(priceMajor);
        const harvestDatePayload =
            type === 'PREORDER' ? expectedHarvestDate : expectedHarvestDate || null;

        setIsSubmitting(true);
        try {
            const saved = initialListing
                ? await updateFarmerListing(initialListing.id, {
                      quantity: quantity.trim(),
                      price: priceMinor,
                      expectedHarvestDate: harvestDatePayload,
                      description: description.trim(),
                      imageUrls: images.map((img) => img.url).filter(Boolean),
                  })
                : await createFarmerListing({
                      cycleId,
                      type,
                      quantity: quantity.trim(),
                      unit: unit.trim(),
                      price: priceMinor,
                      expectedHarvestDate: harvestDatePayload,
                      description: description.trim(),
                      imageUrls: images.map((img) => img.url).filter(Boolean),
                  });

            if (
                initialListing &&
                initialListing.moderationStatus === 'APPROVED' &&
                isMaterialListingEdit(initialListing, {
                    quantity: quantity.trim(),
                    priceMinor,
                    expectedHarvestDate: harvestDatePayload,
                })
            ) {
                toast.success(
                    'Listing updated. Material changes returned it to Pending Review.',
                );
            } else {
                toast.success(
                    isEditing
                        ? 'Listing updated.'
                        : 'Draft listing created. Submit it for admin approval when ready.',
                );
            }
            onSuccess(saved);
        } catch (err) {
            const msg =
                err instanceof Error ? err.message : 'Unable to save listing.';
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
                    {isEditing
                        ? `Edit Listing: ${initialListing?.cropName}`
                        : 'Create Crop Listing'}
                </Card.Title>
                <Card.Description className="text-xs sm:text-sm text-muted">
                    Link a crop cycle, set BDT unit pricing and allocated quantity. New listings start as drafts until submitted and approved by an admin.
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

                    {isEditing && initialListing?.moderationStatus === 'APPROVED' ? (
                        <div className="flex items-start gap-2 rounded border border-warning/40 bg-warning/10 p-3 text-xs text-foreground">
                            <AlertCircle className="size-4 shrink-0 text-warning mt-0.5" />
                            <span>
                                Material changes to quantity, price, or harvest date on an approved listing will return it to moderation review. Existing paid orders retain their price snapshot.
                            </span>
                        </div>
                    ) : null}

                    {!isEditing ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label
                                    htmlFor="listing-cycle"
                                    className="block text-xs font-semibold text-muted mb-1.5"
                                >
                                    Source Crop Cycle{' '}
                                    <span className="text-danger">*</span>
                                </label>
                                <select
                                    id="listing-cycle"
                                    value={cycleId}
                                    onChange={(e) =>
                                        handleCycleChange(e.target.value)
                                    }
                                    className="w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none"
                                >
                                    {cycles.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {c.cropName}
                                            {c.plotCode ? ` (${c.plotCode})` : ''} ·{' '}
                                            {c.harvestRecord
                                                ? `Harvested (${c.harvestRecord.actualQuantity} ${c.harvestRecord.unit})`
                                                : `Pre-order (Est. ${c.expectedHarvestDate})`}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label
                                    htmlFor="listing-type"
                                    className="block text-xs font-semibold text-muted mb-1.5"
                                >
                                    Listing Type{' '}
                                    <span className="text-danger">*</span>
                                </label>
                                <select
                                    id="listing-type"
                                    value={type}
                                    onChange={(e) =>
                                        setType(e.target.value as ApiListingType)
                                    }
                                    className="w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none"
                                >
                                    <option
                                        value="HARVESTED"
                                        disabled={!selectedCycle?.harvestRecord}
                                    >
                                        HARVESTED (Confirmed Harvest Only)
                                    </option>
                                    <option value="PREORDER">
                                        PREORDER (Farmer-Declared Capacity)
                                    </option>
                                </select>
                            </div>
                        </div>
                    ) : null}

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                            <label
                                htmlFor="listing-qty"
                                className="block text-xs font-semibold text-muted mb-1.5"
                            >
                                Allocated Quantity ({unit}){' '}
                                <span className="text-danger">*</span>
                            </label>
                            <input
                                id="listing-qty"
                                type="number"
                                step="any"
                                min={isEditing ? Math.max(0.01, minCommittedQty) : 0.01}
                                required
                                value={quantity}
                                onChange={(e) => setQuantity(e.target.value)}
                                placeholder="e.g. 500"
                                className="w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none"
                            />
                            {isEditing && minCommittedQty > 0 ? (
                                <p className="mt-1 text-[11px] text-muted">
                                    Min allowed (reserved + sold): {minCommittedQty}{' '}
                                    {unit}
                                </p>
                            ) : null}
                        </div>

                        <div>
                            <label
                                htmlFor="listing-price"
                                className="block text-xs font-semibold text-muted mb-1.5"
                            >
                                Price per {unit} (BDT ৳){' '}
                                <span className="text-danger">*</span>
                            </label>
                            <input
                                id="listing-price"
                                type="number"
                                step="0.01"
                                min="0.01"
                                required
                                value={priceMajor}
                                onChange={(e) => setPriceMajor(e.target.value)}
                                placeholder="e.g. 65.00"
                                className="w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="listing-harvest-date"
                                className="block text-xs font-semibold text-muted mb-1.5"
                            >
                                Expected Harvest Date
                                {type === 'PREORDER' ? (
                                    <span className="text-danger"> *</span>
                                ) : null}
                            </label>
                            <input
                                id="listing-harvest-date"
                                type="date"
                                required={type === 'PREORDER'}
                                value={expectedHarvestDate}
                                onChange={(e) =>
                                    setExpectedHarvestDate(e.target.value)
                                }
                                className="w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none"
                            />
                        </div>
                    </div>

                    <div>
                        <label
                            htmlFor="listing-description"
                            className="block text-xs font-semibold text-muted mb-1.5"
                        >
                            Listing Description{' '}
                            <span className="text-danger">*</span>
                        </label>
                        <p className="text-xs text-muted">Add both languages using English || বাংলা.</p>
                        <textarea
                            id="listing-description"
                            rows={4}
                            required
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Describe crop quality, packaging, harvest readiness, and storage conditions..."
                            className="w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none"
                        />
                    </div>

                    <MediaUploader
                        purpose="LISTING_IMAGE"
                        maxFiles={5}
                        label="Listing Photos"
                        helperText="Upload up to 5 crisp photos of your crop lot."
                        value={images}
                        onChange={setImages}
                    />

                    <div className="flex justify-end gap-2 pt-3 border-t border-border/60">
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
                                      ? 'Update Listing'
                                      : 'Save Draft Listing'}
                            </span>
                        </Button>
                    </div>
                </form>
            </Card.Content>
        </Card>
    );
}
