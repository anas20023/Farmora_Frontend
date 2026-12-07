'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { Button } from '@heroui/react';
import { AlertTriangle, Inbox, RefreshCw, ShieldBan } from 'lucide-react';

interface EmptyStateProps {
    title: string;
    description: string;
    icon?: ReactNode;
    action?: ReactNode;
    className?: string;
}

export function EmptyState({
    title,
    description,
    icon,
    action,
    className = '',
}: EmptyStateProps) {
    return (
        <section
            className={`flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-surface p-8 sm:p-12 text-center ${className}`}
        >
            <div className="mx-auto grid size-12 place-items-center rounded-full bg-surface-secondary text-muted">
                {icon ?? <Inbox className="size-6" aria-hidden="true" />}
            </div>
            <h2 className="mt-4 font-display text-lg font-bold text-foreground">
                {title}
            </h2>
            <p className="mt-1.5 max-w-md text-xs sm:text-sm text-muted leading-relaxed">
                {description}
            </p>
            {action ? <div className="mt-5">{action}</div> : null}
        </section>
    );
}

interface RetryableErrorProps {
    title?: string;
    message: string;
    onRetry?: () => void;
    isRetrying?: boolean;
    className?: string;
}

export function RetryableError({
    title = 'Unable to load data',
    message,
    onRetry,
    isRetrying = false,
    className = '',
}: RetryableErrorProps) {
    return (
        <section
            role="alert"
            className={`rounded-lg border border-danger/30 bg-danger/5 p-6 text-foreground ${className}`}
        >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-md bg-danger/15 text-danger">
                        <AlertTriangle className="size-5" aria-hidden="true" />
                    </span>
                    <div>
                        <h2 className="text-sm font-semibold text-foreground">
                            {title}
                        </h2>
                        <p className="mt-1 text-xs sm:text-sm text-muted">
                            {message}
                        </p>
                    </div>
                </div>
                {onRetry ? (
                    <Button
                        variant="outline"
                        size="sm"
                        onPress={onRetry}
                        isDisabled={isRetrying}
                        className="shrink-0 gap-1.5"
                    >
                        <RefreshCw
                            className={`size-3.5 ${isRetrying ? 'animate-spin' : ''}`}
                            aria-hidden="true"
                        />
                        <span>{isRetrying ? 'Retrying…' : 'Try again'}</span>
                    </Button>
                ) : null}
            </div>
        </section>
    );
}

interface ForbiddenStateProps {
    title?: string;
    description?: string;
    backHref?: string;
    backLabel?: string;
}

export function ForbiddenState({
    title = 'Access restricted',
    description = 'Your current account role does not have permission to view or modify this resource.',
    backHref = '/',
    backLabel = 'Return home',
}: ForbiddenStateProps) {
    return (
        <section className="mx-auto max-w-lg rounded-lg border border-border bg-surface p-8 text-center">
            <div className="mx-auto grid size-12 place-items-center rounded-full bg-danger/10 text-danger">
                <ShieldBan className="size-6" aria-hidden="true" />
            </div>
            <h1 className="mt-4 font-display text-xl font-bold text-foreground">
                {title}
            </h1>
            <p className="mt-2 text-sm text-muted leading-relaxed">
                {description}
            </p>
            <div className="mt-6">
                <Link
                    href={backHref}
                    className="inline-flex items-center justify-center rounded bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground hover:bg-accent-hover transition-colors"
                >
                    {backLabel}
                </Link>
            </div>
        </section>
    );
}
