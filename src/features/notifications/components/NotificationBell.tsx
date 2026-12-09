'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Button } from '@heroui/react';
import { Bell, CheckCheck, ExternalLink, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import {
    getNotifications,
    markAllNotificationsRead,
    markNotificationRead,
} from '@/features/notifications/api';
import { useNotificationUnreadCount } from '@/features/notifications/hooks/useNotificationUnreadCount';
import {
    formatNotificationTypeLabel,
    resolveNotificationHref,
} from '@/features/notifications/schemas';
import type {
    NotificationRecord,
    NotificationViewerRole,
} from '@/features/notifications/types';

interface NotificationBellProps {
    viewerRole: NotificationViewerRole;
}

export function NotificationBell({ viewerRole }: NotificationBellProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [items, setItems] = useState<NotificationRecord[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [isMarkingAll, setIsMarkingAll] = useState(false);

    const containerRef = useRef<HTMLDivElement | null>(null);
    const listAbortRef = useRef<AbortController | null>(null);

    const { unreadCount, hasError, refreshCount, abortPolling } =
        useNotificationUnreadCount(true);

    const loadRecent = useCallback(async () => {
        listAbortRef.current?.abort();
        const controller = new AbortController();
        listAbortRef.current = controller;
        setIsLoading(true);
        setLoadError(null);

        try {
            const page = await getNotifications(
                { page: 1, limit: 6 },
                controller.signal,
            );
            if (!controller.signal.aborted) {
                setItems(page.data);
            }
        } catch (err) {
            if (controller.signal.aborted) return;
            setLoadError(
                err instanceof Error
                    ? err.message
                    : 'Unable to load notifications.',
            );
        } finally {
            if (!controller.signal.aborted) {
                setIsLoading(false);
            }
        }
    }, []);

    useEffect(() => {
        if (!isOpen) return;

        const handleMouseDown = (event: MouseEvent) => {
            if (
                containerRef.current &&
                !containerRef.current.contains(event.target as Node)
            ) {
                setIsOpen(false);
            }
        };

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleMouseDown);
        window.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handleMouseDown);
            window.removeEventListener('keydown', handleKeyDown);
            listAbortRef.current?.abort();
        };
    }, [isOpen]);

    // Pause/abort background polling if logout form submits
    useEffect(() => {
        const handleBeforeUnload = () => {
            abortPolling();
        };
        window.addEventListener('beforeunload', handleBeforeUnload);
        return () =>
            window.removeEventListener('beforeunload', handleBeforeUnload);
    }, [abortPolling]);

    const toggleOpen = () => {
        const nextOpen = !isOpen;
        setIsOpen(nextOpen);
        if (nextOpen) {
            void loadRecent();
            void refreshCount();
        }
    };

    const handleMarkRead = async (id: string) => {
        try {
            await markNotificationRead(id);
            setItems((prev) =>
                prev.map((n) =>
                    n.id === id
                        ? { ...n, readAt: n.readAt ?? new Date().toISOString() }
                        : n,
                ),
            );
            void refreshCount();
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : 'Unable to mark notification read.',
            );
        }
    };

    const handleMarkAll = async () => {
        setIsMarkingAll(true);
        try {
            await markAllNotificationsRead();
            const now = new Date().toISOString();
            setItems((prev) => prev.map((n) => ({ ...n, readAt: n.readAt ?? now })));
            await refreshCount();
            toast.success('All notifications marked read.');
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

    const notificationsHref = `/dashboard/${viewerRole}/notifications`;

    return (
        <div ref={containerRef} className="relative">
            <button
                type="button"
                aria-label={
                    unreadCount > 0
                        ? `Notifications (${unreadCount} unread)`
                        : 'Notifications'
                }
                aria-expanded={isOpen}
                onClick={toggleOpen}
                className="relative grid size-9 place-items-center rounded-md border border-border bg-surface text-foreground hover:bg-surface-secondary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
            >
                <Bell className="size-4" aria-hidden="true" />
                {unreadCount > 0 ? (
                    <span className="absolute -top-1.5 -right-1.5 min-w-4 h-4 px-1 rounded-full bg-danger text-[10px] font-bold leading-4 text-white text-center">
                        {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                ) : hasError ? (
                    <span
                        title="Notifications offline"
                        className="absolute -top-1 -right-1 size-2 rounded-full bg-warning"
                    />
                ) : null}
            </button>

            {isOpen ? (
                <section
                    role="dialog"
                    aria-label="Recent notifications"
                    className="absolute right-0 mt-2 z-50 w-80 sm:w-96 rounded-lg border border-border bg-surface shadow-xl overflow-hidden text-xs"
                >
                    <header className="flex items-center justify-between border-b border-border px-4 py-3 bg-surface-secondary/40">
                        <div>
                            <h2 className="font-display text-sm font-bold text-foreground">
                                Notifications
                            </h2>
                            <p className="text-[11px] text-muted">
                                {unreadCount} unread
                            </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                            <Button
                                size="sm"
                                variant="outline"
                                isDisabled={isMarkingAll || unreadCount === 0}
                                onPress={() => {
                                    void handleMarkAll();
                                }}
                                className="h-7 px-2 text-[11px] gap-1"
                            >
                                <CheckCheck className="size-3" />
                                <span>Mark all read</span>
                            </Button>
                        </div>
                    </header>

                    <div className="max-h-80 overflow-y-auto divide-y divide-border/60">
                        {isLoading ? (
                            <div className="p-4 text-center text-muted">
                                Loading notifications...
                            </div>
                        ) : loadError ? (
                            <div className="p-4 space-y-2 text-center">
                                <p className="text-danger font-medium">
                                    {loadError}
                                </p>
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onPress={() => {
                                        void loadRecent();
                                    }}
                                    className="gap-1"
                                >
                                    <RefreshCw className="size-3" />
                                    <span>Retry</span>
                                </Button>
                            </div>
                        ) : items.length === 0 ? (
                            <div className="p-6 text-center text-muted">
                                You are all caught up. Updates for orders, harvests, payments, and disputes will appear here.
                            </div>
                        ) : (
                            items.map((item) => {
                                const targetHref = resolveNotificationHref(
                                    item,
                                    viewerRole,
                                );
                                const isUnread = !item.readAt;
                                return (
                                    <div
                                        key={item.id}
                                        className={`p-3.5 space-y-1 transition-colors ${
                                            isUnread
                                                ? 'bg-accent/5'
                                                : 'bg-surface'
                                        }`}
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <span className="font-semibold text-foreground">
                                                {item.title ||
                                                    formatNotificationTypeLabel(
                                                        item.type,
                                                    )}
                                            </span>
                                            {isUnread ? (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        void handleMarkRead(
                                                            item.id,
                                                        );
                                                    }}
                                                    className="shrink-0 text-[10px] font-semibold text-accent hover:underline"
                                                >
                                                    Mark read
                                                </button>
                                            ) : null}
                                        </div>
                                        <p className="text-muted leading-snug">
                                            {item.message}
                                        </p>
                                        <div className="flex items-center justify-between pt-1 text-[10px] text-muted">
                                            <span>
                                                {item.createdAt
                                                    .replace('T', ' ')
                                                    .slice(0, 16)}
                                            </span>
                                            {targetHref ? (
                                                <Link
                                                    href={targetHref}
                                                    onClick={() => {
                                                        if (isUnread) {
                                                            void handleMarkRead(
                                                                item.id,
                                                            );
                                                        }
                                                        setIsOpen(false);
                                                    }}
                                                    className="inline-flex items-center gap-0.5 font-semibold text-accent hover:underline"
                                                >
                                                    <span>Open</span>
                                                    <ExternalLink className="size-2.5" />
                                                </Link>
                                            ) : null}
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>

                    <footer className="border-t border-border bg-surface-secondary/30 px-4 py-2.5 text-center">
                        <Link
                            href={notificationsHref}
                            onClick={() => setIsOpen(false)}
                            className="font-semibold text-accent hover:underline"
                        >
                            View All Notifications
                        </Link>
                    </footer>
                </section>
            ) : null}
        </div>
    );
}
