export interface NotificationItem {
    id: string;
    userId?: string;
    type: string;
    title: string;
    body?: string | null;
    message?: string | null;
    isRead: boolean;
    readAt?: string | null;
    entityType?: string | null;
    entityId?: string | null;
    createdAt: string;
}

export interface NotificationsListResult {
    items: NotificationItem[];
    unreadCount: number;
    meta: { page: number; limit: number; total: number };
}
