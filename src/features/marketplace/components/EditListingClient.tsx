'use client';

import { useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import {
    ForbiddenState,
    LoadingSkeleton,
    RetryableError,
} from '@/components/common/feedback';
import { useBffQuery } from '@/hooks/useBffQuery';
import { getMyCropCycles } from '@/features/crops-cultivation';
import { getMyFarmerListings } from '@/features/marketplace/api';
import { ListingForm } from './ListingForm';

interface EditListingClientProps {
    listingId: string;
}

export function EditListingClient({ listingId }: EditListingClientProps) {
    const router = useRouter();
    const fetchListings = useCallback(
        (signal: AbortSignal) => getMyFarmerListings(signal),
        [],
    );
    const fetchCycles = useCallback(
        (signal: AbortSignal) => getMyCropCycles(undefined, signal),
        [],
    );

    const listingsQuery = useBffQuery(fetchListings);
    const cyclesQuery = useBffQuery(fetchCycles);

    const listing = listingsQuery.data?.find((item) => item.id === listingId);

    if (listingsQuery.isLoading || cyclesQuery.isLoading) {
        return <LoadingSkeleton variant="detail" label="Loading listing editor" />;
    }

    if (listingsQuery.errorStatus === 403 || cyclesQuery.errorStatus === 403) {
        return (
            <ForbiddenState
                title="Listing access restricted"
                description="Only the listing owner can edit this marketplace listing."
                backHref="/dashboard/farmer/listings"
                backLabel="Back to My Listings"
            />
        );
    }

    if (listingsQuery.error || !listing) {
        return (
            <RetryableError
                title="Unable to load listing"
                message={listingsQuery.error ?? 'Listing not found.'}
                onRetry={() => {
                    listingsQuery.refetch();
                    cyclesQuery.refetch();
                }}
            />
        );
    }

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
                    Edit Listing
                </h1>
            </div>

            <ListingForm
                cycles={cyclesQuery.data ?? []}
                initialListing={listing}
                onSuccess={() => router.push('/dashboard/farmer/listings')}
                onCancel={() => router.push('/dashboard/farmer/listings')}
            />
        </div>
    );
}
