import { bffRequest } from '@/lib/api/bff-client';
import type { ApiResponse } from '@/lib/api/contracts';
import type { NotificationItem, NotificationsListResult } from './types';

function unwrap<T>(payload: ApiResponse<T> | T): T {
    if (
        payload &&
        typeof payload === 'object' &&
        'data' in payload &&
        payload.data !== undefined
    ) {
        return payload.data;
    }
    return payload as T;
}

export async function listNotifications(
    params?: { unreadOnly?: boolean; page?: number; limit?: number },
    signal?: AbortSignal,
): Promise<NotificationsListResult> {
    const qs = new URLSearchParams();
    if (params?.unreadOnly !== undefined) {
        qs.set('unreadOnly', String(params.unreadOnly));
    }
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const query = qs.toString();

    const raw = await bffRequest<any>(
        `/notifications${query ? `?${query}` : ''}`,
        { method: 'GET', signal },
    );

    const payload = unwrap<any>(raw);
    const rawItems: any[] = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.items)
          ? payload.items
          : Array.isArray(payload?.notifications)
            ? payload.notifications
            : [];

    const items: NotificationItem[] = rawItems.map((n) => ({
        ...n,
        isRead: Boolean(n.isRead ?? n.readAt),
        message: n.message ?? n.body ?? null,
    }));

    const unreadCount = Number(
        payload?.unreadCount ??
            raw?.unreadCount ??
            items.filter((n) => !n.isRead).length,
    );

    return {
        items,
        unreadCount,
        meta: raw?.meta ?? {
            page: params?.page ?? 1,
            limit: params?.limit ?? 20,
            total: items.length,
        },
    };
}

export async function getUnreadNotificationCount(
    signal?: AbortSignal,
): Promise<number> {
    const raw = await bffRequest<any>('/notifications/unread-count', {
        method: 'GET',
        signal,
    });
    const data = unwrap<any>(raw);
    if (typeof data === 'number') return data;
    return Number(data?.unreadCount ?? data?.count ?? 0);
}

export async function markNotificationRead(
    id: string,
    signal?: AbortSignal,
): Promise<void> {
    await bffRequest(`/notifications/${encodeURIComponent(id)}/read`, {
        method: 'PATCH',
        signal,
    });
}

export async function markAllNotificationsRead(
    signal?: AbortSignal,
): Promise<void> {
    await bffRequest('/notifications/read-all', {
        method: 'POST',
        signal,
    });
}
