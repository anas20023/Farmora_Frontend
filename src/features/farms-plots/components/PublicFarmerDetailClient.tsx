'use client';

import { useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Card } from '@heroui/react';
import { ArrowLeft, MapPin, Sprout, Star, UserCheck } from 'lucide-react';
import {
    LoadingSkeleton,
    RetryableError,
    StatusBadge,
} from '@/components/common/feedback';
import { useBffQuery } from '@/hooks/useBffQuery';
import { getPublicFarmerProfile } from '@/features/farms-plots/api';
import { formatAreaM2 } from '@/features/farms-plots/schemas';
import { FarmerRatingsSection } from '@/features/reviews';

interface PublicFarmerDetailClientProps {
    farmerId: string;
}

export function PublicFarmerDetailClient({
    farmerId,
}: PublicFarmerDetailClientProps) {
    const fetcher = useCallback(
        (signal: AbortSignal) => getPublicFarmerProfile(farmerId, signal),
        [farmerId],
    );
    const { data: farmer, isLoading, error, refetch } = useBffQuery(fetcher);

    if (isLoading) {
        return (
            <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
                <LoadingSkeleton variant="detail" label="Loading farmer profile" />
            </div>
        );
    }

    if (error || !farmer) {
        return (
            <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-4">
                <Link
                    href="/farms"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-foreground"
                >
                    <ArrowLeft className="size-3.5" />
                    <span>Back to Verified Farms</span>
                </Link>
                <RetryableError
                    title="Producer profile unavailable"
                    message={
                        error ??
                        'This farmer profile is not available or could not be loaded.'
                    }
                    onRetry={refetch}
                />
            </div>
        );
    }

    return (
        <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
            <Link
                href="/farms"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-foreground"
            >
                <ArrowLeft className="size-3.5" />
                <span>Back to Verified Farms</span>
            </Link>

            <Card variant="default" className="border border-border bg-surface">
                <Card.Content className="p-6 space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                            <div className="relative size-16 shrink-0 overflow-hidden rounded-full border border-border bg-surface-secondary">
                                {farmer.profilePhotoUrl ? (
                                    <Image
                                        src={farmer.profilePhotoUrl}
                                        alt={farmer.name}
                                        fill
                                        sizes="64px"
                                        className="object-cover"
                                    />
                                ) : (
                                    <div className="flex h-full w-full items-center justify-center text-accent">
                                        <UserCheck className="size-7" />
                                    </div>
                                )}
                            </div>
                            <div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <h1 className="font-display text-2xl font-bold text-foreground">
                                        {farmer.name}
                                    </h1>
                                    <StatusBadge status={farmer.verificationStatus} />
                                </div>
                                {farmer.location ? (
                                    <p className="mt-1 flex items-center gap-1 text-xs text-muted">
                                        <MapPin className="size-3.5 text-accent" />
                                        <span>{farmer.location}</span>
                                    </p>
                                ) : null}
                            </div>
                        </div>

                        {typeof farmer.ratingAverage === 'number' ? (
                            <div className="rounded-md border border-border bg-surface-secondary/40 px-4 py-2 text-xs">
                                <div className="flex items-center gap-1 font-bold text-foreground">
                                    <Star className="size-4 fill-amber-500 text-amber-500" />
                                    <span>{farmer.ratingAverage.toFixed(1)}</span>
                                </div>
                                <span className="text-[11px] text-muted">
                                    {farmer.reviewsCount ?? 0} verified ratings
                                </span>
                            </div>
                        ) : null}
                    </div>

                    {farmer.description ? (
                        <p className="text-sm text-muted leading-relaxed">
                            {farmer.description}
                        </p>
                    ) : null}

                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                        {farmer.experience ? (
                            <div className="rounded border border-border/60 bg-surface-secondary/40 p-3">
                                <dt className="text-muted font-semibold">
                                    Experience
                                </dt>
                                <dd className="mt-1 text-foreground">
                                    {farmer.experience}
                                </dd>
                            </div>
                        ) : null}
                        {farmer.practices ? (
                            <div className="rounded border border-border/60 bg-surface-secondary/40 p-3">
                                <dt className="text-muted font-semibold">
                                    Agricultural Practices
                                </dt>
                                <dd className="mt-1 text-foreground">
                                    {farmer.practices}
                                </dd>
                            </div>
                        ) : null}
                    </dl>
                </Card.Content>
            </Card>

            {farmer.farms && farmer.farms.length > 0 ? (
                <section className="space-y-3">
                    <h2 className="font-display text-lg font-bold text-foreground">
                        Registered Farms
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {farmer.farms.map((farm) => (
                            <Link
                                key={farm.id}
                                href={`/farms/${farm.id}`}
                                className="rounded-lg border border-border bg-surface p-4 hover:border-accent/50 transition-colors space-y-1.5"
                            >
                                <div className="flex items-center justify-between">
                                    <span className="font-display text-base font-bold text-foreground">
                                        {farm.name}
                                    </span>
                                    <Sprout className="size-4 text-accent" />
                                </div>
                                <p className="text-xs text-muted">{farm.location}</p>
                                <p className="text-xs text-foreground font-medium">
                                    {formatAreaM2(farm.areaM2)} · {farm.soilType}
                                </p>
                            </Link>
                        ))}
                    </div>
                </section>
            ) : null}

            <FarmerRatingsSection farmerId={farmerId} />
        </main>
    );
}
