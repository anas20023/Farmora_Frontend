'use client';

import { useCallback } from 'react';
import Link from 'next/link';
import { Plus, Sprout, UserCheck } from 'lucide-react';
import {
    EmptyState,
    ForbiddenState,
    LoadingSkeleton,
    RetryableError,
} from '@/components/common/feedback';
import { useBffQuery } from '@/hooks/useBffQuery';
import { getMyFarms } from '@/features/farms-plots/api';
import { FarmCard } from './FarmCard';

export function FarmsListClient() {
    const fetcher = useCallback((signal: AbortSignal) => getMyFarms(signal), []);
    const { data: farms, isLoading, error, errorStatus, refetch } =
        useBffQuery(fetcher);

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border/60">
                <div>
                    <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
                        Farms & Plots
                    </h1>
                    <p className="text-sm text-muted">
                        Register agricultural properties, divide them into managed plots, and submit farms for verification.
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <Link
                        href="/dashboard/farmer/profile"
                        className="inline-flex items-center gap-1.5 rounded border border-border bg-surface px-3 py-2 text-xs font-semibold text-foreground hover:bg-surface-secondary transition-colors"
                    >
                        <UserCheck className="size-3.5 text-accent" />
                        <span>Farmer Profile</span>
                    </Link>
                    <Link
                        href="/dashboard/farmer/farms/new"
                        className="inline-flex items-center gap-1.5 rounded bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground hover:bg-accent-hover transition-colors"
                    >
                        <Plus className="size-3.5" />
                        <span>Register Farm</span>
                    </Link>
                </div>
            </div>

            {isLoading ? (
                <LoadingSkeleton variant="cards" count={3} label="Loading farms" />
            ) : errorStatus === 403 ? (
                <ForbiddenState
                    title="Farm management restricted"
                    description="You do not have permission to view or manage farms under this account."
                    backHref="/dashboard"
                    backLabel="Return to Dashboard"
                />
            ) : error ? (
                <RetryableError
                    title="Unable to load your farms"
                    message={error}
                    onRetry={refetch}
                />
            ) : !farms || farms.length === 0 ? (
                <EmptyState
                    title="No farms registered yet"
                    description="Register your first farm with its location, approximate area, soil type, and photos to start dividing plots and publishing harvests."
                    icon={<Sprout className="size-6 text-accent" />}
                    action={
                        <Link
                            href="/dashboard/farmer/farms/new"
                            className="inline-flex items-center gap-1.5 rounded bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground hover:bg-accent-hover transition-colors"
                        >
                            <Plus className="size-3.5" />
                            <span>Register First Farm</span>
                        </Link>
                    }
                />
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {farms.map((farm) => (
                        <FarmCard key={farm.id} farm={farm} />
                    ))}
                </div>
            )}
        </div>
    );
}
