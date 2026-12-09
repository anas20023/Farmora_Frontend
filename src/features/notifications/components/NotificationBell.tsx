'use client';

import { useEffect, useState } from 'react';
import { Bell, Check, CheckCheck, Loader2 } from 'lucide-react';
import { Popover } from '@heroui/react';
import toast from 'react-hot-toast';
import {
    getUnreadNotificationCount,
    listNotifications,
    markAllNotificationsRead,
    markNotificationRead,
    type NotificationItem,
} from '@/features/notifications';

export function NotificationBell() {
    const [unreadCount, setUnreadCount] = useState(0);
    const [items, setItems] = useState<NotificationItem[]>([]);
    const [loading, setLoading] = useState(false);
    const [open, setOpen] = useState(false);

    useEffect(() => {
        const controller = new AbortController();
        const fetchCount = () => {
            getUnreadNotificationCount(controller.signal)
                .then((count) => setUnreadCount(count))
                .catch(() => {});
        };
        fetchCount();
        const timer = window.setInterval(fetchCount, 30000);
        const onFocus = () => fetchCount();
        window.addEventListener('focus', onFocus);
        return () => {
            controller.abort();
            window.clearInterval(timer);
            window.removeEventListener('focus', onFocus);
        };
    }, []);

    const loadNotifications = async () => {
        setLoading(true);
        try {
            const res = await listNotifications({ limit: 15 });
            setItems(res.items);
            setUnreadCount(res.unreadCount);
        } catch {
            // silent if session expired
        } finally {
            setLoading(false);
        }
    };

    const handleMarkRead = async (id: string) => {
        try {
            await markNotificationRead(id);
            setItems((prev) =>
                prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
            );
            setUnreadCount((c) => Math.max(0, c - 1));
        } catch {
            toast.error('Failed to mark notification as read');
        }
    };

    const handleMarkAllRead = async () => {
        try {
            await markAllNotificationsRead();
            setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
            setUnreadCount(0);
            toast.success('All notifications marked as read');
        } catch {
            toast.error('Failed to mark all as read');
        }
    };

    return (
        <Popover
            isOpen={open}
            onOpenChange={(next) => {
                setOpen(next);
                if (next) loadNotifications();
            }}
        >
            <Popover.Trigger>
                <button
                    type="button"
                    aria-label="Notifications"
                    className="relative flex size-9 items-center justify-center rounded text-muted transition-colors hover:bg-surface-secondary hover:text-foreground cursor-pointer"
                >
                    <Bell className="size-4" />
                    {unreadCount > 0 && (
                        <span className="absolute -top-0.5 -right-0.5 flex min-w-4 h-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-accent-foreground">
                            {unreadCount > 99 ? '99+' : unreadCount}
                        </span>
                    )}
                </button>
            </Popover.Trigger>
            <Popover.Content
                placement="bottom end"
                className="mt-2 w-80 rounded border border-border bg-surface p-0 text-surface-foreground shadow-lg"
            >
                <Popover.Dialog className="outline-none">
                    <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
                        <span className="text-xs font-bold text-foreground">
                            Notifications ({unreadCount} unread)
                        </span>
                        {unreadCount > 0 && (
                            <button
                                type="button"
                                onClick={handleMarkAllRead}
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-accent hover:underline cursor-pointer"
                            >
                                <CheckCheck className="size-3" />
                                <span>Mark all read</span>
                            </button>
                        )}
                    </div>

                    <div className="max-h-80 overflow-y-auto divide-y divide-border/60">
                        {loading ? (
                            <div className="flex items-center justify-center gap-2 py-8 text-xs text-muted">
                                <Loader2 className="size-4 animate-spin" />
                                <span>Loading...</span>
                            </div>
                        ) : items.length === 0 ? (
                            <div className="py-8 text-center text-xs text-muted">
                                You&apos;re all caught up!
                            </div>
                        ) : (
                            items.map((n) => (
                                <div
                                    key={n.id}
                                    className={`px-3.5 py-2.5 text-xs ${
                                        n.isRead ? 'bg-surface' : 'bg-accent/5'
                                    }`}
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <p className="font-semibold text-foreground">
                                            {n.title}
                                        </p>
                                        {!n.isRead && (
                                            <button
                                                type="button"
                                                onClick={() => handleMarkRead(n.id)}
                                                className="shrink-0 text-accent hover:opacity-80 cursor-pointer"
                                                title="Mark as read"
                                            >
                                                <Check className="size-3.5" />
                                            </button>
                                        )}
                                    </div>
                                    {(n.body || n.message) && (
                                        <p className="mt-0.5 text-[11px] text-muted leading-relaxed">
                                            {n.body || n.message}
                                        </p>
                                    )}
                                    <p className="mt-1 text-[10px] text-muted/80">
                                        {new Date(n.createdAt).toLocaleString()}
                                    </p>
                                </div>
                            ))
                        )}
                    </div>
                </Popover.Dialog>
            </Popover.Content>
        </Popover>
    );
}
