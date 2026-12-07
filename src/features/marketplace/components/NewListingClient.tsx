'use client';

import { useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Wheat } from 'lucide-react';
import {
    EmptyState,
    ForbiddenState,
    LoadingSkeleton,
    RetryableError,
} from '@/components/common/feedback';
import { useBffQuery } from '@/hooks/useBffQuery';
import { getMyCropCycles } from '@/features/crops-cultivation';
import { ListingForm } from './ListingForm';

export function NewListingClient() {
    const router = useRouter();
    const fetcher = useCallback(
        (signal: AbortSignal) => getMyCropCycles(undefined, signal),
        [],
    );
    const { data: cycles, isLoading, error, errorStatus, refetch } =
        useBffQuery(fetcher);

    return (
        <div className="space-y-6">
            <div>
                <Link
                    href="/dashboard/farmer/listings"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-foreground mb-2"
                >
                    <ArrowLeft className="size-3.5" />
                    <span>Back to Listings</span>
                </Link>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
                    Create Marketplace Listing
                </h1>
            </div>

            {isLoading ? (
                <LoadingSkeleton variant="detail" label="Loading crop cycles" />
            ) : errorStatus === 403 ? (
                <ForbiddenState
                    title="Listing creation restricted"
                    description="Only enrolled and verified farmers can create crop listings."
                    backHref="/dashboard/farmer"
                    backLabel="Back to Farmer Console"
                />
            ) : error ? (
                <RetryableError
                    title="Could not load crop cycles"
                    message={error}
                    onRetry={refetch}
                />
            ) : !cycles || cycles.length === 0 ? (
                <EmptyState
                    title="No crop cycles available to list"
                    description="Start a crop cycle on one of your farm plots before creating a marketplace listing."
                    icon={<Wheat className="size-6 text-accent" />}
                    action={
                        <Link
                            href="/dashboard/farmer/crops"
                            className="inline-flex items-center rounded bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground hover:bg-accent-hover transition-colors"
                        >
                            Go to Crops & Cultivation
                        </Link>
                    }
                />
            ) : (
                <ListingForm
                    cycles={cycles}
                    onSuccess={() => router.push('/dashboard/farmer/listings')}
                    onCancel={() => router.push('/dashboard/farmer/listings')}
                />
            )}
        </div>
    );
}
