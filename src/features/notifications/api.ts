import { bffRequest } from '@/lib/api/bff-client';
import type { ApiResponse, Paginated } from '@/lib/api/contracts';
import type { NotificationRecord, UnreadCountResponse } from './types';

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

function normalizePaginated(
    raw:
        | Paginated<NotificationRecord>
        | ApiResponse<NotificationRecord[]>
        | NotificationRecord[],
    page = 1,
    limit = 20,
): Paginated<NotificationRecord> {
    if (Array.isArray(raw)) {
        return { data: raw, meta: { page, limit, total: raw.length } };
    }
    if (raw && typeof raw === 'object' && 'data' in raw) {
        const list = Array.isArray(raw.data) ? raw.data : [];
        const meta =
            'meta' in raw && raw.meta
                ? raw.meta
                : { page, limit, total: list.length };
        return { data: list, meta };
    }
    return { data: [], meta: { page, limit, total: 0 } };
}

export async function getNotifications(
    params?: { page?: number; limit?: number; unread?: boolean },
    signal?: AbortSignal,
): Promise<Paginated<NotificationRecord>> {
    const page = params?.page ?? 1;
    const limit = params?.limit ?? 20;
    const qs = new URLSearchParams({
        page: String(page),
        limit: String(limit),
    });
    if (params?.unread === true) {
        qs.set('unread', 'true');
    }

    const raw = await bffRequest<
        | Paginated<NotificationRecord>
        | ApiResponse<NotificationRecord[]>
        | NotificationRecord[]
    >(`/notifications?${qs.toString()}`, {
        method: 'GET',
        signal,
    });

    return normalizePaginated(raw, page, limit);
}

export async function getUnreadNotificationCount(
    signal?: AbortSignal,
): Promise<number> {
    const raw = await bffRequest<
        | ApiResponse<UnreadCountResponse | { unreadCount?: number }>
        | UnreadCountResponse
        | { unreadCount?: number }
    >('/notifications/unread-count', {
        method: 'GET',
        signal,
    });

    const data = unwrap(raw);
    if (typeof data === 'number') return data;
    if (data && typeof data === 'object') {
        if ('count' in data && typeof data.count === 'number') {
            return data.count;
        }
        if ('unreadCount' in data && typeof data.unreadCount === 'number') {
            return data.unreadCount;
        }
    }
    return 0;
}

export async function markNotificationRead(
    notificationId: string,
): Promise<NotificationRecord> {
    const raw = await bffRequest<
        ApiResponse<NotificationRecord> | NotificationRecord
    >(`/notifications/${encodeURIComponent(notificationId)}/read`, {
        method: 'PATCH',
    });
    return unwrap(raw);
}

export async function markAllNotificationsRead(): Promise<void> {
    await bffRequest<unknown>('/notifications/read-all', {
        method: 'POST',
    });
}
