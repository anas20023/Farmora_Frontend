'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@heroui/react';
import {
    Bell,
    Check,
    CheckCheck,
    ExternalLink,
    RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
    EmptyState,
    ForbiddenState,
    LoadingSkeleton,
    RetryableError,
    StatusBadge,
} from '@/components/common/feedback';
import { useBffQuery } from '@/hooks/useBffQuery';
import {
    getNotifications,
    markAllNotificationsRead,
    markNotificationRead,
} from '@/features/notifications/api';
import {
    dispatchNotificationsRefresh,
    formatNotificationTypeLabel,
    NOTIFICATIONS_POLL_INTERVAL_MS,
    resolveNotificationHref,
} from '@/features/notifications/schemas';
import type { NotificationViewerRole } from '@/features/notifications/types';

interface NotificationsClientProps {
    viewerRole: NotificationViewerRole;
}

export function NotificationsClient({ viewerRole }: NotificationsClientProps) {
    const [unreadOnly, setUnreadOnly] = useState(false);
    const [page, setPage] = useState(1);
    const [busyId, setBusyId] = useState<string | null>(null);
    const [isMarkingAll, setIsMarkingAll] = useState(false);

    const fetcher = useCallback(
        (signal: AbortSignal) =>
            getNotifications(
                { page, limit: 20, unread: unreadOnly },
                signal,
            ),
        [page, unreadOnly],
    );

    const { data, isLoading, error, errorStatus, refetch } =
        useBffQuery(fetcher);
    const notifications = data?.data ?? [];
    const meta = data?.meta ?? { page: 1, limit: 20, total: 0 };
    const totalPages = Math.max(1, Math.ceil(meta.total / meta.limit));

    useEffect(() => {
        if (errorStatus === 401) return;

        let intervalId: ReturnType<typeof setInterval> | null = null;
        const schedulePoll = () => {
            if (intervalId) {
                clearInterval(intervalId);
                intervalId = null;
            }
            if (document.visibilityState === 'visible') {
                intervalId = setInterval(() => {
                    refetch();
                }, NOTIFICATIONS_POLL_INTERVAL_MS);
            }
        };

        const handleVisibility = () => {
            if (document.visibilityState === 'visible') {
                refetch();
                schedulePoll();
            } else if (intervalId) {
                clearInterval(intervalId);
                intervalId = null;
            }
        };

        const handleFocus = () => {
            refetch();
        };

        schedulePoll();
        document.addEventListener('visibilitychange', handleVisibility);
        window.addEventListener('focus', handleFocus);

        return () => {
            if (intervalId) clearInterval(intervalId);
            document.removeEventListener('visibilitychange', handleVisibility);
            window.removeEventListener('focus', handleFocus);
        };
    }, [errorStatus, refetch]);

    const handleMarkRead = async (id: string) => {
        setBusyId(id);
        try {
            await markNotificationRead(id);
            toast.success('Notification marked read.');
            dispatchNotificationsRefresh();
            refetch();
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : 'Unable to mark notification read.',
            );
        } finally {
            setBusyId(null);
        }
    };

    const handleMarkAllRead = async () => {
        setIsMarkingAll(true);
        try {
            await markAllNotificationsRead();
            toast.success('All notifications marked read.');
            dispatchNotificationsRefresh();
            refetch();
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : 'Unable to mark all notifications read.',
            );
        } finally {
            setIsMarkingAll(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-2 border-b border-border/60">
                <div>
                    <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
                        Notifications Inbox
                    </h1>
                    <p className="text-sm text-muted">
                        Durable alerts for order lifecycles, harvest updates, simulated payments, and mediation events. Auto-refreshes every 30s while visible.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <Button
                        size="sm"
                        variant="outline"
                        onPress={() => refetch()}
                        className="gap-1.5"
                    >
                        <RefreshCw className="size-3.5" />
                        <span>Refresh</span>
                    </Button>
                    <Button
                        size="sm"
                        variant="primary"
                        isDisabled={isMarkingAll || notifications.length === 0}
                        onPress={() => {
                            void handleMarkAllRead();
                        }}
                        className="bg-accent text-accent-foreground hover:bg-accent-hover gap-1.5 font-semibold"
                    >
                        <CheckCheck className="size-3.5" />
                        <span>
                            {isMarkingAll ? 'Marking...' : 'Mark All Read'}
                        </span>
                    </Button>
                </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface p-3 sm:p-4 text-xs">
                <button
                    type="button"
                    onClick={() => {
                        setUnreadOnly(false);
                        setPage(1);
                    }}
                    className={`rounded-md px-3 py-1.5 font-semibold transition-colors ${
                        !unreadOnly
                            ? 'bg-accent text-accent-foreground'
                            : 'text-muted hover:text-foreground hover:bg-surface-secondary'
                    }`}
                >
                    All Notifications
                </button>
                <button
                    type="button"
                    onClick={() => {
                        setUnreadOnly(true);
                        setPage(1);
                    }}
                    className={`rounded-md px-3 py-1.5 font-semibold transition-colors ${
                        unreadOnly
                            ? 'bg-accent text-accent-foreground'
                            : 'text-muted hover:text-foreground hover:bg-surface-secondary'
                    }`}
                >
                    Unread Only
                </button>
            </div>

            {isLoading ? (
                <LoadingSkeleton
                    variant="list"
                    count={5}
                    label="Loading notifications"
                />
            ) : errorStatus === 403 ? (
                <ForbiddenState
                    title="Notifications access restricted"
                    description="Sign in with an active account to read your notifications."
                    backHref="/dashboard"
                    backLabel="Return to Dashboard"
                />
            ) : error ? (
                <RetryableError
                    title="Unable to load notifications"
                    message={error}
                    onRetry={refetch}
                />
            ) : notifications.length === 0 ? (
                <EmptyState
                    title={
                        unreadOnly
                            ? 'No unread notifications'
                            : 'No notifications yet'
                    }
                    description={
                        unreadOnly
                            ? 'Switch to All Notifications to view previously read alerts.'
                            : 'Order, harvest, payment, and review alerts will appear here.'
                    }
                    icon={<Bell className="size-6 text-accent" />}
                />
            ) : (
                <div className="space-y-3">
                    {notifications.map((item) => {
                        const isUnread = !item.readAt;
                        const targetHref = resolveNotificationHref(
                            item,
                            viewerRole,
                        );
                        return (
                            <article
                                key={item.id}
                                className={`rounded-lg border p-4 sm:p-5 space-y-2 text-xs transition-colors ${
                                    isUnread
                                        ? 'border-accent/50 bg-accent/5'
                                        : 'border-border bg-surface'
                                }`}
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="rounded bg-surface-secondary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-muted">
                                            {formatNotificationTypeLabel(
                                                item.type,
                                            )}
                                        </span>
                                        <StatusBadge
                                            status={
                                                isUnread ? 'PENDING' : 'ACTIVE'
                                            }
                                            label={isUnread ? 'Unread' : 'Read'}
                                            tone={
                                                isUnread ? 'warning' : 'default'
                                            }
                                        />
                                    </div>
                                    <span className="font-mono text-muted">
                                        {item.createdAt
                                            .replace('T', ' ')
                                            .slice(0, 19)}
                                    </span>
                                </div>

                                <h2 className="font-display text-sm font-bold text-foreground">
                                    {item.title}
                                </h2>
                                <p className="text-muted leading-relaxed">
                                    {item.message}
                                </p>

                                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/60">
                                    {targetHref ? (
                                        <Link
                                            href={targetHref}
                                            onClick={() => {
                                                if (isUnread) {
                                                    void handleMarkRead(item.id);
                                                }
                                            }}
                                            className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
                                        >
                                            <span>View Related Record</span>
                                            <ExternalLink className="size-3.5" />
                                        </Link>
                                    ) : (
                                        <span className="text-[11px] text-muted">
                                            Informational notice
                                        </span>
                                    )}

                                    {isUnread ? (
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            isDisabled={busyId === item.id}
                                            onPress={() => {
                                                void handleMarkRead(item.id);
                                            }}
                                            className="gap-1"
                                        >
                                            <Check className="size-3.5" />
                                            <span>Mark Read</span>
                                        </Button>
                                    ) : null}
                                </div>
                            </article>
                        );
                    })}

                    {totalPages > 1 ? (
                        <div className="flex items-center justify-between pt-2 text-xs">
                            <span className="text-muted">
                                Page {meta.page} of {totalPages}
                            </span>
                            <div className="flex gap-2">
                                <Button
                                    size="sm"
                                    variant="outline"
                                    isDisabled={page <= 1}
                                    onPress={() =>
                                        setPage((p) => Math.max(1, p - 1))
                                    }
                                >
                                    Previous
                                </Button>
                                <Button
                                    size="sm"
                                    variant="outline"
                                    isDisabled={page >= totalPages}
                                    onPress={() =>
                                        setPage((p) =>
                                            Math.min(totalPages, p + 1),
                                        )
                                    }
                                >
                                    Next
                                </Button>
                            </div>
                        </div>
                    ) : null}
                </div>
            )}
        </div>
    );
}
