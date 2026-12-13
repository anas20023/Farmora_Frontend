'use client';

import { LoadingSkeleton } from '@/components/common/feedback/LoadingSkeleton';

import { useCallback, useState, type FormEvent } from 'react';
import { Button, Card } from '@heroui/react';
import { Save, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import {
    AREA_UNIT_LABELS,
    formatAreaM2,
    MediaUploader,
    toSquareMeters,
    type AreaUnit,
    type MediaAsset,
} from '@/features/farms-plots';
import { useBffQuery } from '@/hooks/useBffQuery';
import {
    createPlotCropCycle,
    searchCropTypes,
} from '@/features/crops-cultivation/api';
import {
    CROP_CATEGORY_OPTIONS,
    CULTIVATION_METHOD_OPTIONS,
    validateCropCycleInput,
} from '@/features/crops-cultivation/schemas';
import type {
    CropCycleRecord,
    CropTypeCatalogItem,
    CultivationMethod,
} from '@/features/crops-cultivation/types';

interface CropFormProps {
    plotId: string;
    plotCode: string;
    plotAreaM2: number;
    onSuccess: (cycle: CropCycleRecord) => void;
    onCancel?: () => void;
}

export function CropForm({
    plotId,
    plotCode,
    plotAreaM2,
    onSuccess,
    onCancel,
}: CropFormProps) {
    const [catalogSearch, setCatalogSearch] = useState('');
    const [cropTypeId, setCropTypeId] = useState('');
    const [cropName, setCropName] = useState('');
    const [category, setCategory] = useState('VEGETABLE');
    const [variety, setVariety] = useState('');
    const [plantingDate, setPlantingDate] = useState('');
    const [expectedHarvestDate, setExpectedHarvestDate] = useState('');
    const [area, setArea] = useState('');
    const [areaUnit, setAreaUnit] = useState<AreaUnit>('DECIMAL');
    const [method, setMethod] = useState<CultivationMethod>('ORGANIC');
    const [seedInfo, setSeedInfo] = useState('');
    const [fertilizerInfo, setFertilizerInfo] = useState('');
    const [images, setImages] = useState<MediaAsset[]>([]);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const fetchCatalog = useCallback(
        (signal: AbortSignal) => searchCropTypes(catalogSearch, signal),
        [catalogSearch],
    );
    const catalogQuery = useBffQuery(fetchCatalog);
    const catalogItems = catalogQuery.data ?? [];

    const parsedArea = Number.parseFloat(area);
    const previewM2 =
        Number.isFinite(parsedArea) && parsedArea > 0
            ? toSquareMeters(parsedArea, areaUnit)
            : 0;

    const handlePickCatalogItem = (item: CropTypeCatalogItem) => {
        setCropTypeId(item.id);
        setCropName(item.name);
        if (item.category) setCategory(item.category);
        if (item.variety) setVariety(item.variety);
    };

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setErrorMessage(null);

        const resolvedCropTypeId =
            cropTypeId ||
            catalogItems.find(
                (item) =>
                    item.name.toLowerCase() === cropName.trim().toLowerCase(),
            )?.id ||
            catalogItems.find(
                (item) => item.category.toUpperCase() === category.toUpperCase(),
            )?.id ||
            catalogItems[0]?.id;

        if (!resolvedCropTypeId) {
            setErrorMessage(
                'Please select a crop type from the Approved Crop Catalog.',
            );
            return;
        }

        const validationError = validateCropCycleInput({
            cropName,
            category,
            plantingDate,
            expectedHarvestDate,
            area,
            areaUnit,
            plotAreaM2,
        });

        if (validationError) {
            setErrorMessage(validationError);
            return;
        }

        setIsSubmitting(true);
        try {
            const created = await createPlotCropCycle(plotId, {
                cropTypeId: resolvedCropTypeId,
                cropName: cropName.trim(),
                category,
                variety: variety.trim() || undefined,
                plantingDate,
                expectedHarvestDate,
                area: Number.parseFloat(area),
                areaUnit,
                method,
                seedInfo: seedInfo.trim() || undefined,
                fertilizerInfo: fertilizerInfo.trim() || undefined,
                imageUrls: images.map((image) => image.url).filter(Boolean),
            });
            toast.success(`Crop cycle started on ${plotCode}.`);
            onSuccess(created);
        } catch (err) {
            const msg =
                err instanceof Error
                    ? err.message
                    : 'Could not start crop cycle.';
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
                    Start Crop Cycle on {plotCode}
                </Card.Title>
                <Card.Description className="text-xs sm:text-sm text-muted">
                    Plot capacity: <span className="font-semibold text-foreground">{formatAreaM2(plotAreaM2)}</span>. Only one active crop cycle per plot is permitted.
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

                    {/* Searchable Crop Catalog */}
                    <div className="rounded-md border border-border/70 bg-surface-secondary/30 p-4 space-y-3">
                        <label
                            htmlFor="catalog-search"
                            className="block text-xs font-semibold text-foreground"
                        >
                            Search Approved Crop Catalog (optional quick fill)
                        </label>
                        <div className="relative flex items-center">
                            <span className="pointer-events-none absolute left-3 text-muted">
                                <Search className="size-4 text-accent" />
                            </span>
                            <input
                                id="catalog-search"
                                type="search"
                                value={catalogSearch}
                                onChange={(e) => setCatalogSearch(e.target.value)}
                                placeholder="Search e.g. Miniket Rice, Roma Tomato, Lentil..."
                                className="w-full rounded border border-border bg-background py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                            />
                        </div>
                        {catalogQuery.isLoading ? (
                            <LoadingSkeleton variant="compact" count={1} label="Loading crop catalog..." />
                        ) : catalogItems.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                                {catalogItems.slice(0, 12).map((item) => (
                                    <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => handlePickCatalogItem(item)}
                                        className={`rounded border px-2.5 py-1 text-xs transition-colors cursor-pointer ${
                                            cropTypeId === item.id
                                                ? 'border-accent bg-accent/15 text-accent font-semibold'
                                                : 'border-border bg-surface text-foreground hover:border-accent hover:text-accent'
                                        }`}
                                    >
                                        {item.name}
                                        {item.variety ? ` · ${item.variety}` : ''}
                                    </button>
                                ))}
                            </div>
                        ) : null}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                            <label
                                htmlFor="crop-name"
                                className="block text-xs font-semibold text-muted mb-1.5"
                            >
                                Crop Type <span className="text-danger">*</span>
                            </label>
                            <select
                                id="crop-name"
                                required
                                value={cropTypeId}
                                onChange={(e) => {
                                    const picked = catalogItems.find(
                                        (item) => item.id === e.target.value,
                                    );
                                    if (picked) {
                                        handlePickCatalogItem(picked);
                                    } else {
                                        setCropTypeId('');
                                        setCropName('');
                                    }
                                }}
                                className="w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                            >
                                <option value="">
                                    {catalogQuery.isLoading
                                        ? 'Loading crop catalog...'
                                        : catalogItems.length === 0
                                          ? 'No approved crops found'
                                          : 'Select an approved crop'}
                                </option>
                                {catalogItems.map((item) => (
                                    <option key={item.id} value={item.id}>
                                        {item.name}
                                        {item.variety ? ` (${item.variety})` : ''}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label
                                htmlFor="crop-category"
                                className="block text-xs font-semibold text-muted mb-1.5"
                            >
                                Category <span className="text-danger">*</span>
                            </label>
                            <select
                                id="crop-category"
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                                className="w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                            >
                                {CROP_CATEGORY_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label
                                htmlFor="crop-variety"
                                className="block text-xs font-semibold text-muted mb-1.5"
                            >
                                Variety
                            </label>
                            <input
                                id="crop-variety"
                                type="text"
                                value={variety}
                                onChange={(e) => setVariety(e.target.value)}
                                placeholder="e.g. BARI Tomato-14"
                                className="w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label
                                htmlFor="planting-date"
                                className="block text-xs font-semibold text-muted mb-1.5"
                            >
                                Planting Date <span className="text-danger">*</span>
                            </label>
                            <input
                                id="planting-date"
                                type="date"
                                required
                                value={plantingDate}
                                onChange={(e) => setPlantingDate(e.target.value)}
                                className="w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="expected-harvest-date"
                                className="block text-xs font-semibold text-muted mb-1.5"
                            >
                                Estimated Harvest Date{' '}
                                <span className="text-danger">*</span>
                            </label>
                            <input
                                id="expected-harvest-date"
                                type="date"
                                required
                                min={plantingDate || undefined}
                                value={expectedHarvestDate}
                                onChange={(e) =>
                                    setExpectedHarvestDate(e.target.value)
                                }
                                className="w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                            <label
                                htmlFor="cycle-area"
                                className="block text-xs font-semibold text-muted mb-1.5"
                            >
                                Land Area <span className="text-danger">*</span>
                            </label>
                            <input
                                id="cycle-area"
                                type="number"
                                step="any"
                                min="0.01"
                                required
                                value={area}
                                onChange={(e) => setArea(e.target.value)}
                                placeholder="e.g. 40"
                                className="w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                            />
                            {previewM2 > 0 ? (
                                <p className="mt-1 text-[11px] text-muted">
                                    ≈ {Math.round(previewM2).toLocaleString('en-US')} m²
                                </p>
                            ) : null}
                        </div>

                        <div>
                            <label
                                htmlFor="cycle-area-unit"
                                className="block text-xs font-semibold text-muted mb-1.5"
                            >
                                Area Unit <span className="text-danger">*</span>
                            </label>
                            <select
                                id="cycle-area-unit"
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

                        <div>
                            <label
                                htmlFor="cultivation-method"
                                className="block text-xs font-semibold text-muted mb-1.5"
                            >
                                Cultivation Method{' '}
                                <span className="text-danger">*</span>
                            </label>
                            <select
                                id="cultivation-method"
                                value={method}
                                onChange={(e) =>
                                    setMethod(e.target.value as CultivationMethod)
                                }
                                className="w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                            >
                                {CULTIVATION_METHOD_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label
                                htmlFor="seed-info"
                                className="block text-xs font-semibold text-muted mb-1.5"
                            >
                                Seed Information
                            </label>
                            <textarea
                                id="seed-info"
                                rows={2}
                                value={seedInfo}
                                onChange={(e) => setSeedInfo(e.target.value)}
                                placeholder="e.g. Certified BADC batch #402, non-GMO seed treatment"
                                className="w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="fertilizer-info"
                                className="block text-xs font-semibold text-muted mb-1.5"
                            >
                                Fertilizer & Soil Inputs
                            </label>
                            <textarea
                                id="fertilizer-info"
                                rows={2}
                                value={fertilizerInfo}
                                onChange={(e) =>
                                    setFertilizerInfo(e.target.value)
                                }
                                placeholder="e.g. Vermicompost 2t/acre, Neem cake basal dressing"
                                className="w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                            />
                        </div>
                    </div>

                    <MediaUploader
                        purpose="CROP_PROGRESS"
                        maxFiles={1}
                        label="Crop photo"
                        helperText="Add an identifying crop photo now. You can replace it later from Edit Crop."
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
                                    ? 'Starting Cycle…'
                                    : 'Start Crop Cycle'}
                            </span>
                        </Button>
                    </div>
                </form>
            </Card.Content>
        </Card>
    );
}
