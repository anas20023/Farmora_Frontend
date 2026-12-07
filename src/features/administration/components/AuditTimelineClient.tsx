'use client';

import { useCallback, useState } from 'react';
import { History } from 'lucide-react';
import {
    EmptyState,
    ForbiddenState,
    LoadingSkeleton,
    RetryableError,
} from '@/components/common/feedback';
import { useBffQuery } from '@/hooks/useBffQuery';
import { getAdminAuditEvents } from '@/features/administration/api';

export function AuditTimelineClient() {
    const [actionFilter, setActionFilter] = useState('');

    const fetcher = useCallback(
        (signal: AbortSignal) =>
            getAdminAuditEvents({ action: actionFilter, limit: 30 }, signal),
        [actionFilter],
    );

    const { data, isLoading, error, errorStatus, refetch } =
        useBffQuery(fetcher);
    const events = data?.data ?? [];

    return (
        <div className="space-y-6">
            <div className="pb-2 border-b border-border/60">
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
                    Platform Audit Log
                </h1>
                <p className="text-sm text-muted">
                    Immutable record of privileged administrative decisions, moderation actions, and account updates.
                </p>
            </div>

            <div className="rounded-lg border border-border bg-surface p-3 sm:p-4 text-xs">
                <label
                    htmlFor="audit-action-filter"
                    className="block font-semibold text-muted mb-1.5"
                >
                    Filter by Action Code
                </label>
                <input
                    id="audit-action-filter"
                    type="search"
                    value={actionFilter}
                    onChange={(e) => setActionFilter(e.target.value)}
                    placeholder="e.g. LISTING_APPROVED, VERIFICATION_REJECTED, USER_SUSPENDED..."
                    className="w-full sm:max-w-md rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none"
                />
            </div>

            {isLoading ? (
                <LoadingSkeleton
                    variant="table"
                    count={5}
                    label="Loading audit events"
                />
            ) : errorStatus === 403 ? (
                <ForbiddenState
                    title="Audit log restricted"
                    description="Only administrators can inspect platform audit events."
                    backHref="/dashboard"
                    backLabel="Return to Dashboard"
                />
            ) : error ? (
                <RetryableError
                    title="Unable to load audit log"
                    message={error}
                    onRetry={refetch}
                />
            ) : events.length === 0 ? (
                <EmptyState
                    title="No audit events recorded"
                    description="Administrative actions will appear here with actor, target, reason, and request ID."
                    icon={<History className="size-6 text-accent" />}
                />
            ) : (
                <div className="overflow-x-auto rounded-lg border border-border bg-surface">
                    <table className="w-full text-left text-xs">
                        <thead className="border-b border-border bg-surface-secondary/60 text-muted uppercase text-[11px]">
                            <tr>
                                <th className="px-4 py-3 font-semibold">Timestamp</th>
                                <th className="px-4 py-3 font-semibold">Actor</th>
                                <th className="px-4 py-3 font-semibold">Action</th>
                                <th className="px-4 py-3 font-semibold">Target</th>
                                <th className="px-4 py-3 font-semibold">Reason</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/70">
                            {events.map((ev) => (
                                <tr key={ev.id} className="hover:bg-surface-secondary/30">
                                    <td className="px-4 py-3 font-mono text-muted whitespace-nowrap">
                                        {ev.createdAt.replace('T', ' ').slice(0, 19)}
                                    </td>
                                    <td className="px-4 py-3 font-medium text-foreground">
                                        {ev.actorName ?? ev.actorId}
                                    </td>
                                    <td className="px-4 py-3 font-mono font-semibold text-accent">
                                        {ev.action}
                                    </td>
                                    <td className="px-4 py-3 text-foreground">
                                        {ev.target}
                                    </td>
                                    <td className="px-4 py-3 text-muted">
                                        {ev.reason ?? '—'}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
