'use client';

import { useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Card } from '@heroui/react';
import { ArrowLeft, Calendar, MapPin, ShieldCheck, Sprout } from 'lucide-react';
import {
    EmptyState,
    LoadingSkeleton,
    RetryableError,
    StatusBadge,
} from '@/components/common/feedback';
import { useBffQuery } from '@/hooks/useBffQuery';
import { formatBdtMinor } from '@/lib/api/contracts';
import { getPublicFarm } from '@/features/farms-plots/api';
import { formatAreaM2 } from '@/features/farms-plots/schemas';

interface PublicFarmDetailClientProps {
    farmId: string;
}

export function PublicFarmDetailClient({ farmId }: PublicFarmDetailClientProps) {
    const fetcher = useCallback(
        (signal: AbortSignal) => getPublicFarm(farmId, signal),
        [farmId],
    );
    const { data: farm, isLoading, error, refetch } = useBffQuery(fetcher);

    if (isLoading) {
        return (
            <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
                <LoadingSkeleton variant="detail" label="Loading public farm profile" />
            </div>
        );
    }

    if (error || !farm) {
        return (
            <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-4">
                <Link
                    href="/farms"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-foreground"
                >
                    <ArrowLeft className="size-3.5" />
                    <span>Back to Verified Farms</span>
                </Link>
                <RetryableError
                    title="Farm profile unavailable"
                    message={
                        error ??
                        'This farm profile is not published or could not be loaded.'
                    }
                    onRetry={refetch}
                />
            </div>
        );
    }

    return (
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
            <div>
                <Link
                    href="/farms"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-foreground mb-3"
                >
                    <ArrowLeft className="size-3.5" />
                    <span>Back to Verified Farms</span>
                </Link>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                            <h1 className="font-display text-3xl font-bold text-foreground">
                                {farm.name}
                            </h1>
                            <StatusBadge status={farm.verificationStatus} />
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-4 text-sm text-muted">
                            <span className="inline-flex items-center gap-1.5">
                                <MapPin className="size-4 text-accent" />
                                {farm.location}
                            </span>
                            {farm.farmerName ? (
                                <Link
                                    href={`/farmers/${farm.farmerId}`}
                                    className="inline-flex items-center gap-1 text-accent font-medium hover:underline"
                                >
                                    <ShieldCheck className="size-4" />
                                    Producer: {farm.farmerName}
                                </Link>
                            ) : null}
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 space-y-4">
                    <div className="relative aspect-16/10 w-full overflow-hidden rounded-lg border border-border bg-surface-secondary">
                        {farm.images[0] ? (
                            <Image
                                src={farm.images[0].url}
                                alt={farm.name}
                                fill
                                sizes="(max-width: 1024px) 100vw, 60vw"
                                className="object-cover"
                            />
                        ) : (
                            <div className="flex h-full w-full items-center justify-center text-muted">
                                <Sprout className="size-10" />
                            </div>
                        )}
                    </div>
                    {farm.images.length > 1 ? (
                        <div className="grid grid-cols-4 gap-2">
                            {farm.images.slice(1, 5).map((img) => (
                                <div
                                    key={img.mediaId}
                                    className="relative aspect-4/3 overflow-hidden rounded border border-border bg-surface-secondary"
                                >
                                    <Image
                                        src={img.url}
                                        alt={farm.name}
                                        fill
                                        sizes="160px"
                                        className="object-cover"
                                    />
                                </div>
                            ))}
                        </div>
                    ) : null}
                </div>

                <Card
                    variant="default"
                    className="lg:col-span-5 border border-border bg-surface"
                >
                    <Card.Header className="px-6 pt-6 pb-2">
                        <Card.Title className="font-display text-lg font-bold text-foreground">
                            Verified Farm Specifications
                        </Card.Title>
                    </Card.Header>
                    <Card.Content className="px-6 py-4 space-y-4">
                        <dl className="grid grid-cols-1 min-[400px]:grid-cols-2 gap-4 text-sm">
                            <div className="rounded border border-border/60 bg-surface-secondary/40 p-3">
                                <dt className="text-muted">Registered Area</dt>
                                <dd className="mt-1 font-semibold text-foreground">
                                    {formatAreaM2(farm.areaM2)}
                                </dd>
                            </div>
                            <div className="rounded border border-border/60 bg-surface-secondary/40 p-3">
                                <dt className="text-muted">Soil Profile</dt>
                                <dd className="mt-1 font-semibold text-foreground">
                                    {farm.soilType}
                                </dd>
                            </div>
                        </dl>
                        <p className="text-sm text-muted leading-relaxed">
                            {farm.description}
                        </p>
                    </Card.Content>
                </Card>
            </div>

            <section className="space-y-4">
                <h2 className="font-display text-xl font-bold text-foreground">
                    Published Crop Listings
                </h2>
                {farm.publishedCrops.length === 0 ? (
                    <EmptyState
                        title="No active published listings"
                        description="This farm currently has no approved public listings in the marketplace."
                        icon={<Sprout className="size-6 text-accent" />}
                    />
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {farm.publishedCrops.map((crop) => (
                            <Card
                                key={crop.id}
                                variant="default"
                                className="border border-border bg-surface"
                            >
                                <Card.Content className="p-4 space-y-2 text-sm">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="font-display text-base font-bold text-foreground">
                                            {crop.cropName}
                                        </span>
                                        {crop.listingType ? (
                                            <StatusBadge status={crop.listingType} />
                                        ) : null}
                                    </div>
                                    {crop.variety ? (
                                        <p className="text-muted">
                                            Variety: {crop.variety}
                                        </p>
                                    ) : null}
                                    {typeof crop.priceMinor === 'number' ? (
                                        <p className="font-mono text-sm font-bold text-accent">
                                            {formatBdtMinor(crop.priceMinor, false)}
                                            {crop.unit ? ` / ${crop.unit}` : ''}
                                        </p>
                                    ) : null}
                                    {crop.expectedHarvestDate ? (
                                        <p className="inline-flex items-center gap-1 text-muted">
                                            <Calendar className="size-3.5 text-accent" />
                                            <span>
                                                Expected Harvest: {crop.expectedHarvestDate}
                                            </span>
                                        </p>
                                    ) : null}
                                </Card.Content>
                            </Card>
                        ))}
                    </div>
                )}
            </section>
        </main>
    );
}
