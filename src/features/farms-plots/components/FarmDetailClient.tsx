'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Button, Card } from '@heroui/react';
import {
    ArrowLeft,
    Edit3,
    Layers,
    MapPin,
    Plus,
    ShieldCheck,
    Sprout,
    Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
    ForbiddenState,
    LoadingSkeleton,
    RetryableError,
    StatusBadge,
} from '@/components/common/feedback';
import { useBffQuery } from '@/hooks/useBffQuery';
import {
    deleteFarmerFarm,
    getFarmPlots,
    getMyFarm,
    submitFarmVerification,
} from '@/features/farms-plots/api';
import { formatAreaM2 } from '@/features/farms-plots/schemas';
import { FarmForm } from './FarmForm';
import { PlotForm } from './PlotForm';
import { PlotTable } from './PlotTable';

interface FarmDetailClientProps {
    farmId: string;
}

export function FarmDetailClient({ farmId }: FarmDetailClientProps) {
    const router = useRouter();
    const [isEditingFarm, setIsEditingFarm] = useState(false);
    const [isAddingPlot, setIsAddingPlot] = useState(false);
    const [isSubmittingVerification, setIsSubmittingVerification] =
        useState(false);
    const [isDeletingFarm, setIsDeletingFarm] = useState(false);

    const handleDeleteFarm = async () => {
        if (!window.confirm('Delete this farm? This action cannot be undone.')) {
            return;
        }
        setIsDeletingFarm(true);
        try {
            await deleteFarmerFarm(farmId);
            toast.success('Farm deleted');
            router.push('/dashboard/farmer/farms');
        } catch (err: any) {
            toast.error(err?.message || 'Failed to delete farm');
            setIsDeletingFarm(false);
        }
    };

    const fetchFarm = useCallback(
        (signal: AbortSignal) => getMyFarm(farmId, signal),
        [farmId],
    );
    const fetchPlots = useCallback(
        (signal: AbortSignal) => getFarmPlots(farmId, signal),
        [farmId],
    );

    const farmQuery = useBffQuery(fetchFarm);
    const plotsQuery = useBffQuery(fetchPlots);

    const farm = farmQuery.data;
    const plots = plotsQuery.data ?? [];

    const allocatedM2 =
        farm?.allocatedPlotAreaM2 ??
        plots.reduce((acc, plot) => acc + (plot.areaM2 || 0), 0);
    const remainingM2 = Math.max(
        0,
        farm?.remainingAreaM2 ?? (farm ? farm.areaM2 - allocatedM2 : 0),
    );
    const allocationPercent =
        farm && farm.areaM2 > 0
            ? Math.min(100, Math.round((allocatedM2 / farm.areaM2) * 100))
            : 0;

    const handleSubmitVerification = async () => {
        if (!farm) return;
        setIsSubmittingVerification(true);
        try {
            await submitFarmVerification(farm.id);
            toast.success('Farm verification request submitted for admin review.');
            farmQuery.refetch();
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : 'Could not submit verification request.',
            );
        } finally {
            setIsSubmittingVerification(false);
        }
    };

    if (farmQuery.isLoading) {
        return <LoadingSkeleton variant="detail" label="Loading farm details" />;
    }

    if (farmQuery.errorStatus === 403) {
        return (
            <ForbiddenState
                title="Farm access restricted"
                description="Only the owner of this farm can view or manage its private plots and verification settings."
                backHref="/dashboard/farmer/farms"
                backLabel="Back to My Farms"
            />
        );
    }

    if (farmQuery.error || !farm) {
        return (
            <RetryableError
                title="Unable to load farm"
                message={farmQuery.error ?? 'Farm record was not found.'}
                onRetry={() => {
                    farmQuery.refetch();
                    plotsQuery.refetch();
                }}
            />
        );
    }

    const canSubmitVerification =
        farm.verificationStatus === 'NONE' ||
        farm.verificationStatus === 'REJECTED';

    return (
        <div className="space-y-6">
            {/* Header & Actions */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <Link
                        href="/dashboard/farmer/farms"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-foreground mb-2"
                    >
                        <ArrowLeft className="size-3.5" />
                        <span>Back to My Farms</span>
                    </Link>
                    <div className="flex flex-wrap items-center gap-2.5">
                        <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
                            {farm.name}
                        </h1>
                        <StatusBadge status={farm.verificationStatus} />
                    </div>
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
                        <MapPin className="size-4 text-accent" />
                        <span>{farm.location}</span>
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onPress={() => setIsEditingFarm((prev) => !prev)}
                        className="gap-1.5"
                    >
                        <Edit3 className="size-3.5" />
                        <span>{isEditingFarm ? 'Close Editor' : 'Edit Farm'}</span>
                    </Button>

                    {canSubmitVerification ? (
                        <Button
                            variant="primary"
                            size="sm"
                            isDisabled={isSubmittingVerification}
                            onPress={handleSubmitVerification}
                            className="bg-accent text-accent-foreground hover:bg-accent-hover gap-1.5 font-semibold"
                        >
                            <ShieldCheck className="size-3.5" />
                            <span>
                                {isSubmittingVerification
                                    ? 'Submitting…'
                                    : 'Submit for Verification'}
                            </span>
                        </Button>
                    ) : null}

                    <Button
                        size="sm"
                        variant="outline"
                        isDisabled={isDeletingFarm}
                        onPress={handleDeleteFarm}
                        className="text-danger border-danger/30 hover:bg-danger/10 gap-1.5"
                    >
                        <Trash2 className="size-3.5" />
                        <span>{isDeletingFarm ? 'Deleting…' : 'Delete Farm'}</span>
                    </Button>
                </div>
            </div>

            {farm.verificationStatus === 'REJECTED' && farm.rejectionReason ? (
                <div
                    role="alert"
                    className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-xs text-danger"
                >
                    <strong>Verification feedback: </strong>
                    {farm.rejectionReason}
                </div>
            ) : null}

            {/* Edit Farm Form */}
            {isEditingFarm ? (
                <FarmForm
                    initialFarm={farm}
                    onSuccess={(updated) => {
                        farmQuery.setData(updated);
                        setIsEditingFarm(false);
                    }}
                    onCancel={() => setIsEditingFarm(false)}
                />
            ) : null}

            {/* Farm Overview + Land Capacity */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <Card
                    variant="default"
                    className="lg:col-span-8 border border-border bg-surface"
                >
                    <Card.Content className="p-6 space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <div className="rounded-md border border-border/60 bg-surface-secondary/40 p-3">
                                <span className="text-[11px] text-muted uppercase font-semibold">
                                    Total Area
                                </span>
                                <p className="mt-1 font-display text-lg font-bold text-foreground">
                                    {formatAreaM2(farm.areaM2)}
                                </p>
                            </div>
                            <div className="rounded-md border border-border/60 bg-surface-secondary/40 p-3">
                                <span className="text-[11px] text-muted uppercase font-semibold">
                                    Remaining Unallocated
                                </span>
                                <p className="mt-1 font-display text-lg font-bold text-accent">
                                    {formatAreaM2(remainingM2)}
                                </p>
                            </div>
                            <div className="rounded-md border border-border/60 bg-surface-secondary/40 p-3">
                                <span className="text-[11px] text-muted uppercase font-semibold">
                                    Soil Profile
                                </span>
                                <p className="mt-1 font-semibold text-sm text-foreground">
                                    {farm.soilType}
                                </p>
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs text-muted">
                                <span className="flex items-center gap-1.5 font-medium">
                                    <Layers className="size-3.5 text-accent" />
                                    Allocated across {plots.length} plot(s)
                                </span>
                                <span className="font-semibold text-foreground">
                                    {allocationPercent}% utilized
                                </span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-surface-secondary">
                                <div
                                    className="h-full rounded-full bg-accent transition-all"
                                    style={{ width: `${allocationPercent}%` }}
                                />
                            </div>
                        </div>

                        <p className="text-sm text-muted leading-relaxed">
                            {farm.description}
                        </p>
                    </Card.Content>
                </Card>

                <Card
                    variant="default"
                    className="lg:col-span-4 border border-border bg-surface"
                >
                    <Card.Header className="px-5 pt-5 pb-2">
                        <Card.Title className="text-sm font-semibold text-foreground">
                            Farm Media
                        </Card.Title>
                    </Card.Header>
                    <Card.Content className="px-5 pb-5">
                        {(farm.images?.length ?? 0) > 0 ? (
                            <div className="grid grid-cols-2 gap-2">
                                {(farm.images ?? []).slice(0, 4).map((img) => (
                                    <div
                                        key={img.mediaId}
                                        className="relative aspect-[4/3] overflow-hidden rounded border border-border bg-surface-secondary"
                                    >
                                        <Image
                                            src={img.url}
                                            alt={farm.name}
                                            fill
                                            sizes="180px"
                                            className="object-cover"
                                        />
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="flex h-32 flex-col items-center justify-center rounded border border-dashed border-border text-xs text-muted">
                                <Sprout className="size-6 mb-1" />
                                <span>No farm photos uploaded</span>
                            </div>
                        )}
                    </Card.Content>
                </Card>
            </div>

            {/* Plots Management Section */}
            <section className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 className="font-display text-xl font-bold text-foreground">
                            Farm Plots ({plots.length})
                        </h2>
                        <p className="text-xs text-muted">
                            Divide your holding into plots. Sum of plot areas cannot exceed total farm area.
                        </p>
                    </div>
                    <Button
                        variant="primary"
                        size="sm"
                        isDisabled={remainingM2 <= 0 && !isAddingPlot}
                        onPress={() => setIsAddingPlot((prev) => !prev)}
                        className="bg-accent text-accent-foreground hover:bg-accent-hover gap-1.5 font-semibold"
                    >
                        <Plus className="size-3.5" />
                        <span>{isAddingPlot ? 'Hide Form' : 'Add Plot'}</span>
                    </Button>
                </div>

                {isAddingPlot ? (
                    <PlotForm
                        farmId={farm.id}
                        remainingAreaM2={remainingM2}
                        onSuccess={() => {
                            setIsAddingPlot(false);
                            plotsQuery.refetch();
                            farmQuery.refetch();
                        }}
                        onCancel={() => setIsAddingPlot(false)}
                    />
                ) : null}

                {plotsQuery.isLoading ? (
                    <LoadingSkeleton
                        variant="table"
                        count={3}
                        label="Loading farm plots"
                    />
                ) : plotsQuery.error ? (
                    <RetryableError
                        title="Unable to load plots"
                        message={plotsQuery.error}
                        onRetry={plotsQuery.refetch}
                    />
                ) : (
                    <PlotTable
                        farmId={farm.id}
                        plots={plots}
                        onAddPlotClick={() => setIsAddingPlot(true)}
                    />
                )}
            </section>
        </div>
    );
}
