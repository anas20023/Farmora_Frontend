'use client';

import { useCallback, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Button, Card } from '@heroui/react';
import Image from 'next/image';
import { ArrowLeft, Calendar, Edit3, Save, Sprout } from 'lucide-react';
import toast from 'react-hot-toast';
import {
    ForbiddenState,
    LoadingSkeleton,
    RetryableError,
    StatusBadge,
} from '@/components/common/feedback';
import { useBffQuery } from '@/hooks/useBffQuery';
import { formatAreaM2, MediaUploader, type MediaAsset } from '@/features/farms-plots';
import {
    getCropCycle,
    getCropCycleProgress,
    updateCropCycle,
} from '@/features/crops-cultivation/api';
import { CULTIVATION_METHOD_OPTIONS } from '@/features/crops-cultivation/schemas';
import { CultivationStepper } from './CultivationStepper';
import { ProgressUpdateForm } from './ProgressUpdateForm';
import { CropTimeline } from './CropTimeline';
import { CropGallery } from './CropGallery';
import { HarvestSummary } from './HarvestSummary';

interface CropCycleDetailClientProps {
    cycleId: string;
}

type CycleTab = 'progress' | 'gallery' | 'harvest';

export function CropCycleDetailClient({ cycleId }: CropCycleDetailClientProps) {
    const [activeTab, setActiveTab] = useState<CycleTab>('progress');
    const [isEditingMetadata, setIsEditingMetadata] = useState(false);
    const [editHarvestDate, setEditHarvestDate] = useState('');
    const [editMethod, setEditMethod] = useState('');
    const [editSeedInfo, setEditSeedInfo] = useState('');
    const [editFertilizerInfo, setEditFertilizerInfo] = useState('');
    const [editImages, setEditImages] = useState<MediaAsset[]>([]);
    const [isSavingMeta, setIsSavingMeta] = useState(false);

    const fetchCycle = useCallback(
        (signal: AbortSignal) => getCropCycle(cycleId, signal),
        [cycleId],
    );
    const fetchProgress = useCallback(
        (signal: AbortSignal) => getCropCycleProgress(cycleId, signal),
        [cycleId],
    );

    const cycleQuery = useBffQuery(fetchCycle);
    const progressQuery = useBffQuery(fetchProgress);

    const cycle = cycleQuery.data;
    const events = progressQuery.data ?? cycle?.events ?? [];
    const currentCropImage = [...events]
        .reverse()
        .flatMap((event) => event.images ?? [])
        .find((image) => image.url)?.url;

    const openMetadataEditor = () => {
        if (!cycle) return;
        setEditHarvestDate(cycle.expectedHarvestDate);
        setEditMethod(cycle.method);
        setEditSeedInfo(cycle.seedInfo ?? '');
        setEditFertilizerInfo(cycle.fertilizerInfo ?? '');
        setEditImages([]);
        setIsEditingMetadata((prev) => !prev);
    };

    const handleSaveMetadata = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!cycle) return;

        if (editHarvestDate && editHarvestDate < cycle.plantingDate) {
            toast.error('Estimated harvest date must be on or after planting date.');
            return;
        }

        setIsSavingMeta(true);
        try {
            const updated = await updateCropCycle(cycle.id, {
                expectedHarvestDate: editHarvestDate || undefined,
                method: editMethod || undefined,
                seedInfo: editSeedInfo.trim() || undefined,
                fertilizerInfo: editFertilizerInfo.trim() || undefined,
                imageUrls: editImages.map((image) => image.url).filter(Boolean),
            });
            cycleQuery.setData(updated);
            await progressQuery.refetch();
            setIsEditingMetadata(false);
            toast.success('Cultivation metadata updated.');
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : 'Unable to update cultivation details.',
            );
        } finally {
            setIsSavingMeta(false);
        }
    };

    if (cycleQuery.isLoading) {
        return <LoadingSkeleton variant="detail" label="Loading crop cycle" />;
    }

    if (cycleQuery.errorStatus === 403) {
        return (
            <ForbiddenState
                title="Crop cycle access restricted"
                description="Only the owner of this farm and plot can view or update this cultivation cycle."
                backHref="/dashboard/farmer/crops"
                backLabel="Back to My Crops"
            />
        );
    }

    if (cycleQuery.error || !cycle) {
        return (
            <RetryableError
                title="Unable to load crop cycle"
                message={cycleQuery.error ?? 'Crop cycle not found.'}
                onRetry={() => {
                    cycleQuery.refetch();
                    progressQuery.refetch();
                }}
            />
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <Link
                        href="/dashboard/farmer/crops"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-foreground mb-2"
                    >
                        <ArrowLeft className="size-3.5" />
                        <span>Back to Crops & Cultivation</span>
                    </Link>
                    <div className="flex flex-wrap items-center gap-2.5">
                        <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
                            {cycle.cropName}
                            {cycle.variety ? ` · ${cycle.variety}` : ''}
                        </h1>
                        <StatusBadge status={cycle.status} />
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-muted">
                        <span className="inline-flex items-center gap-1">
                            <Sprout className="size-3.5 text-accent" />
                            {cycle.plotCode ? `Plot ${cycle.plotCode}` : 'Assigned Plot'}
                            {cycle.farmName ? ` · ${cycle.farmName}` : ''}
                        </span>
                        <span>•</span>
                        <span>{formatAreaM2(cycle.areaM2)}</span>
                        <span>•</span>
                        <span className="inline-flex items-center gap-1">
                            <Calendar className="size-3.5 text-accent" />
                            {cycle.plantingDate} → {cycle.expectedHarvestDate}
                        </span>
                    </div>
                </div>

                {currentCropImage ? (
                    <div className="relative h-28 w-40 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-secondary sm:h-32 sm:w-48">
                        <Image
                            src={currentCropImage}
                            alt={`${cycle.cropName} current crop photo`}
                            fill
                            sizes="192px"
                            className="object-cover"
                        />
                    </div>
                ) : null}

                {cycle.status === 'ACTIVE' ? (
                    <Button
                        variant="outline"
                        size="sm"
                        onPress={openMetadataEditor}
                        className="gap-1.5 self-start sm:self-center"
                    >
                        <Edit3 className="size-3.5" />
                        <span>
                            {isEditingMetadata ? 'Close Editor' : 'Edit Metadata'}
                        </span>
                    </Button>
                ) : null}
            </div>

            {isEditingMetadata ? (
                <Card variant="default" className="border border-border bg-surface">
                    <Card.Content className="p-5">
                        <form onSubmit={handleSaveMetadata} className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label
                                        htmlFor="meta-harvest-date"
                                        className="block text-xs font-semibold text-muted mb-1"
                                    >
                                        Estimated Harvest Date
                                    </label>
                                    <input
                                        id="meta-harvest-date"
                                        type="date"
                                        min={cycle.plantingDate}
                                        value={editHarvestDate}
                                        onChange={(e) =>
                                            setEditHarvestDate(e.target.value)
                                        }
                                        className="w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none"
                                    />
                                </div>
                                <div>
                                    <label
                                        htmlFor="meta-method"
                                        className="block text-xs font-semibold text-muted mb-1"
                                    >
                                        Cultivation Method
                                    </label>
                                    <select
                                        id="meta-method"
                                        value={editMethod}
                                        onChange={(e) =>
                                            setEditMethod(e.target.value)
                                        }
                                        className="w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none"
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
                                        htmlFor="meta-seed"
                                        className="block text-xs font-semibold text-muted mb-1"
                                    >
                                        Seed Information
                                    </label>
                                    <input
                                        id="meta-seed"
                                        type="text"
                                        value={editSeedInfo}
                                        onChange={(e) =>
                                            setEditSeedInfo(e.target.value)
                                        }
                                        className="w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none"
                                    />
                                </div>
                                <div>
                                    <label
                                        htmlFor="meta-fertilizer"
                                        className="block text-xs font-semibold text-muted mb-1"
                                    >
                                        Fertilizer Information
                                    </label>
                                    <input
                                        id="meta-fertilizer"
                                        type="text"
                                        value={editFertilizerInfo}
                                        onChange={(e) =>
                                            setEditFertilizerInfo(e.target.value)
                                        }
                                        className="w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none"
                                    />
                                </div>
                            </div>
                            <MediaUploader
                                purpose="CROP_PROGRESS"
                                maxFiles={1}
                                label="Replace crop photo"
                                helperText="Optional. Select a new photo to add it as the current crop image. Leave empty to keep the existing photo."
                                value={editImages}
                                onChange={setEditImages}
                            />
                            <div className="flex justify-end">
                                <Button
                                    type="submit"
                                    variant="primary"
                                    size="sm"
                                    isDisabled={isSavingMeta}
                                    className="bg-accent text-accent-foreground hover:bg-accent-hover gap-1.5"
                                >
                                    <Save className="size-3.5" />
                                    <span>{isSavingMeta ? 'Saving…' : 'Save Changes'}</span>
                                </Button>
                            </div>
                        </form>
                    </Card.Content>
                </Card>
            ) : null}

            {/* 7-Stage SRS Stepper */}
            <CultivationStepper currentStage={cycle.stage} />

            {/* Sub-navigation Tabs */}
            <div className="border-b border-border flex gap-2 overflow-x-auto">
                {(
                    [
                        { id: 'progress', label: `Progress & Timeline (${events.length})` },
                        { id: 'gallery', label: 'Photo Gallery' },
                        { id: 'harvest', label: 'Harvest Confirmation' },
                    ] as const
                ).map((tab) => (
                    <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`whitespace-nowrap border-b-2 px-4 py-2.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                            activeTab === tab.id
                                ? 'border-accent text-accent font-semibold'
                                : 'border-transparent text-muted hover:text-foreground'
                        }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {activeTab === 'progress' ? (
                <div className="space-y-6">
                    {cycle.status === 'ACTIVE' ? (
                        <ProgressUpdateForm
                            cycleId={cycle.id}
                            currentStage={cycle.stage}
                            onAdded={() => {
                                cycleQuery.refetch();
                                progressQuery.refetch();
                            }}
                        />
                    ) : null}

                    {progressQuery.isLoading ? (
                        <LoadingSkeleton
                            variant="list"
                            count={3}
                            label="Loading cultivation timeline"
                        />
                    ) : progressQuery.error ? (
                        <RetryableError
                            title="Could not load progress timeline"
                            message={progressQuery.error}
                            onRetry={progressQuery.refetch}
                        />
                    ) : (
                        <CropTimeline events={events} />
                    )}
                </div>
            ) : null}

            {activeTab === 'gallery' ? (
                <CropGallery events={events} />
            ) : null}

            {activeTab === 'harvest' ? (
                <HarvestSummary
                    cycle={cycle}
                    onConfirmed={() => {
                        cycleQuery.refetch();
                        progressQuery.refetch();
                    }}
                />
            ) : null}
        </div>
    );
}
