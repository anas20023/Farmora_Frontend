'use client';

import { Skeleton } from '@heroui/react';

export interface LoadingSkeletonProps {
    variant?: 'cards' | 'table' | 'detail' | 'list' | 'dashboard' | 'charts';
    count?: number;
    label?: string;
}

export function LoadingSkeleton({
    variant = 'cards',
    count = 6,
    label = 'Loading content',
}: LoadingSkeletonProps) {
    if (variant === 'table') {
        return (
            <div
                role="status"
                aria-busy="true"
                aria-label={label}
                className="rounded-lg border border-border bg-surface p-4 sm:p-6 space-y-3"
            >
                <div className="flex items-center justify-between gap-4 pb-2 border-b border-border">
                    <Skeleton className="h-5 w-40 rounded" />
                    <Skeleton className="h-8 w-28 rounded" />
                </div>
                {Array.from({ length: count }).map((_, index) => (
                    <div
                        key={index}
                        className="grid grid-cols-12 items-center gap-3 py-2 border-b border-border/50 last:border-b-0"
                    >
                        <Skeleton className="col-span-4 h-4 rounded" />
                        <Skeleton className="col-span-3 h-4 rounded" />
                        <Skeleton className="col-span-3 h-4 rounded" />
                        <Skeleton className="col-span-2 h-6 rounded" />
                    </div>
                ))}
                <span className="sr-only">{label}</span>
            </div>
        );
    }

    if (variant === 'detail') {
        return (
            <div
                role="status"
                aria-busy="true"
                aria-label={label}
                className="rounded-lg border border-border bg-surface p-6 space-y-6"
            >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-2">
                        <Skeleton className="h-7 w-56 rounded" />
                        <Skeleton className="h-4 w-72 rounded" />
                    </div>
                    <Skeleton className="h-9 w-32 rounded" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <Skeleton className="h-24 rounded-md" />
                    <Skeleton className="h-24 rounded-md" />
                    <Skeleton className="h-24 rounded-md" />
                </div>
                <Skeleton className="h-48 w-full rounded-md" />
                <span className="sr-only">{label}</span>
            </div>
        );
    }

    if (variant === 'list') {
        return (
            <div
                role="status"
                aria-busy="true"
                aria-label={label}
                className="space-y-3"
            >
                {Array.from({ length: count }).map((_, index) => (
                    <div
                        key={index}
                        className="flex items-center justify-between gap-4 rounded-lg border border-border bg-surface p-4"
                    >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                            <Skeleton className="size-11 shrink-0 rounded-md" />
                            <div className="space-y-2 flex-1">
                                <Skeleton className="h-4 w-48 max-w-full rounded" />
                                <Skeleton className="h-3 w-64 max-w-full rounded" />
                            </div>
                        </div>
                        <Skeleton className="h-8 w-20 shrink-0 rounded" />
                    </div>
                ))}
                <span className="sr-only">{label}</span>
            </div>
        );
    }

    if (variant === 'dashboard') {
        return (
            <div
                role="status"
                aria-busy="true"
                aria-label={label}
                className="space-y-6"
            >
                {/* Metric strip */}
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 rounded border border-border bg-surface p-6">
                    {Array.from({ length: 4 }).map((_, index) => (
                        <div key={index} className="space-y-2">
                            <Skeleton className="h-3 w-24 rounded" />
                            <Skeleton className="h-7 w-16 rounded" />
                        </div>
                    ))}
                </div>

                {/* Chart row */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {Array.from({ length: 2 }).map((_, index) => (
                        <div
                            key={index}
                            className="rounded border border-border bg-surface p-5 space-y-4"
                        >
                            <Skeleton className="h-4 w-40 rounded" />
                            <Skeleton className="h-56 w-full rounded-md" />
                        </div>
                    ))}
                </div>

                {/* List row */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {Array.from({ length: 2 }).map((_, index) => (
                        <div
                            key={index}
                            className="rounded border border-border bg-surface p-5 space-y-3"
                        >
                            <Skeleton className="h-4 w-44 rounded" />
                            {Array.from({ length: 3 }).map((__, rowIndex) => (
                                <div
                                    key={rowIndex}
                                    className="flex items-center justify-between gap-4 py-2"
                                >
                                    <div className="space-y-1.5 flex-1">
                                        <Skeleton className="h-3.5 w-40 rounded" />
                                        <Skeleton className="h-3 w-56 rounded" />
                                    </div>
                                    <Skeleton className="h-4 w-16 shrink-0 rounded" />
                                </div>
                            ))}
                        </div>
                    ))}
                </div>

                <span className="sr-only">{label}</span>
            </div>
        );
    }

    if (variant === 'charts') {
        return (
            <div
                role="status"
                aria-busy="true"
                aria-label={label}
                className="space-y-6"
            >
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {Array.from({ length: 4 }).map((_, index) => (
                        <div
                            key={index}
                            className="rounded border border-border bg-surface p-5 space-y-4"
                        >
                            <div className="flex items-center justify-between">
                                <Skeleton className="h-4 w-36 rounded" />
                                <Skeleton className="h-3 w-20 rounded" />
                            </div>
                            <Skeleton className="h-52 w-full rounded-md" />
                        </div>
                    ))}
                </div>
                <span className="sr-only">{label}</span>
            </div>
        );
    }

    return (
        <div
            role="status"
            aria-busy="true"
            aria-label={label}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
        >
            {Array.from({ length: count }).map((_, index) => (
                <div
                    key={index}
                    className="rounded-lg border border-border bg-surface overflow-hidden p-4 space-y-4"
                >
                    <Skeleton className="aspect-[16/10] w-full rounded-md" />
                    <div className="space-y-2">
                        <Skeleton className="h-4 w-24 rounded" />
                        <Skeleton className="h-5 w-3/4 rounded" />
                        <Skeleton className="h-3.5 w-full rounded" />
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-border/60">
                        <Skeleton className="h-6 w-20 rounded" />
                        <Skeleton className="h-8 w-24 rounded" />
                    </div>
                </div>
            ))}
            <span className="sr-only">{label}</span>
        </div>
    );
}
