'use client';

import { useCallback } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import {
    ForbiddenState,
    LoadingSkeleton,
    RetryableError,
} from '@/components/common/feedback';
import { useBffQuery } from '@/hooks/useBffQuery';
import { getMyFarmerProfile } from '@/features/farms-plots/api';
import { FarmerProfileForm } from './FarmerProfileForm';

export function FarmerProfileClient() {
    const fetcher = useCallback(
        (signal: AbortSignal) => getMyFarmerProfile(signal),
        [],
    );

    const { data, isLoading, error, errorStatus, refetch, setData } =
        useBffQuery(fetcher);

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <Link
                        href="/dashboard/farmer/farms"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-foreground mb-2"
                    >
                        <ArrowLeft className="size-3.5" />
                        <span>Back to My Farms</span>
                    </Link>
                    <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
                        Farmer Profile
                    </h1>
                    <p className="text-sm text-muted">
                        Manage your producer biography, agricultural practices, and verification readiness.
                    </p>
                </div>
            </div>

            {isLoading ? (
                <LoadingSkeleton variant="detail" label="Loading farmer profile" />
            ) : errorStatus === 403 ? (
                <ForbiddenState
                    title="Farmer profile restricted"
                    description="Only approved or enrolled farmer accounts can manage producer profiles."
                    backHref="/dashboard/farmer"
                    backLabel="Back to Farmer Console"
                />
            ) : error ? (
                <RetryableError
                    title="Could not load farmer profile"
                    message={error}
                    onRetry={refetch}
                />
            ) : data ? (
                <FarmerProfileForm
                    initialProfile={data}
                    onSaved={(updated) => setData(updated)}
                />
            ) : null}
        </div>
    );
}
