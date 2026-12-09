import type {
    NotificationRecord,
    NotificationViewerRole,
} from './types';

export const NOTIFICATIONS_POLL_INTERVAL_MS = 30_000;
export const NOTIFICATIONS_REFRESH_EVENT = 'farmora:notifications-refresh';

export function dispatchNotificationsRefresh(): void {
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent(NOTIFICATIONS_REFRESH_EVENT));
    }
}

export function formatNotificationTypeLabel(type: string): string {
    return type
        .toLowerCase()
        .split('_')
        .map((part) => (part ? `${part[0].toUpperCase()}${part.slice(1)}` : ''))
        .join(' ');
}

/**
 * Resolves a role-authorized target link for a notification's referenced entity.
 * Returns null if no safe/authorized target route applies so stale or unmapped
 * references never produce dead links.
 */
export function resolveNotificationHref(
    notification: NotificationRecord,
    viewerRole: NotificationViewerRole,
): string | null {
    const rawId = notification.entityId ?? notification.entityRef ?? null;
    const entityId = rawId?.trim() ? encodeURIComponent(rawId.trim()) : null;
    const kind = (notification.entityType ?? notification.type ?? '').toUpperCase();

    if (
        kind.includes('ORDER') ||
        kind.includes('PAYMENT') ||
        kind.includes('REFUND') ||
        kind.includes('CANCELLATION')
    ) {
        return entityId
            ? `/dashboard/${viewerRole}/orders/${entityId}`
            : `/dashboard/${viewerRole}/orders`;
    }

    if (kind.includes('DELIVERY')) {
        if (viewerRole === 'admin') {
            return entityId
                ? `/dashboard/admin/orders/${entityId}`
                : '/dashboard/admin/deliveries';
        }
        return entityId
            ? `/dashboard/${viewerRole}/orders/${entityId}`
            : `/dashboard/${viewerRole}/orders`;
    }

    if (kind.includes('DISPUTE')) {
        return `/dashboard/${viewerRole}/disputes`;
    }

    if (kind.includes('HARVEST') || kind.includes('CROP')) {
        if (viewerRole === 'farmer') {
            return entityId
                ? `/dashboard/farmer/crops/${entityId}`
                : '/dashboard/farmer/crops';
        }
        return viewerRole === 'buyer'
            ? '/dashboard/buyer/orders'
            : '/dashboard/admin/orders';
    }

    if (kind.includes('LISTING')) {
        if (viewerRole === 'farmer') {
            return entityId
                ? `/dashboard/farmer/listings/${entityId}/edit`
                : '/dashboard/farmer/listings';
        }
        if (viewerRole === 'admin') {
            return '/dashboard/admin/listings';
        }
        return entityId ? `/marketplace/${entityId}` : '/marketplace';
    }

    if (kind.includes('VERIFICATION')) {
        return viewerRole === 'admin'
            ? '/dashboard/admin/verifications'
            : viewerRole === 'farmer'
              ? '/dashboard/farmer/profile'
              : null;
    }

    if (kind.includes('REVIEW') || kind.includes('RATING')) {
        if (viewerRole === 'buyer') return '/dashboard/buyer/reviews';
        if (viewerRole === 'admin') return '/dashboard/admin/reviews';
        return '/dashboard/farmer/profile';
    }

    return null;
}
