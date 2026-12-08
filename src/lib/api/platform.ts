import { bffRequest } from '@/lib/api/bff-client';
import type { ApiResponse, Paginated } from '@/lib/api/contracts';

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

// ─── ImageKit Media Helpers ───────────────────────────────────────────────────

export type BackendMediaPurpose =
    | 'CROP_PROGRESS'
    | 'LISTING_IMAGE'
    | 'PROFILE'
    | 'GENERAL';

export interface ImageKitUploadAuthResponse {
    provider: 'IMAGEKIT';
    token: string;
    expire: number;
    signature: string;
    publicKey: string;
    urlEndpoint: string;
    folder: string;
    requestedBy: string;
}

export async function getImageKitUploadAuth(
    purpose: BackendMediaPurpose = 'GENERAL',
    signal?: AbortSignal,
): Promise<ImageKitUploadAuthResponse> {
    const raw = await bffRequest<ApiResponse<ImageKitUploadAuthResponse>>(
        `/media/auth?purpose=${encodeURIComponent(purpose)}`,
        { method: 'GET', signal },
    );
    return unwrap(raw);
}

export async function deleteImageKitMedia(fileId: string): Promise<{ deleted: boolean; fileId: string }> {
    const raw = await bffRequest<ApiResponse<{ deleted: boolean; fileId: string }>>(
        `/media/${encodeURIComponent(fileId)}`,
        { method: 'DELETE' },
    );
    return unwrap(raw);
}

// ─── Payments, Commission & Delivery ──────────────────────────────────────────

export async function getPaymentById(paymentId: string, signal?: AbortSignal) {
    const raw = await bffRequest<ApiResponse<Record<string, unknown>>>(
        `/payments/${encodeURIComponent(paymentId)}`,
        { method: 'GET', signal },
    );
    return unwrap(raw);
}

export async function getOrderPaymentBreakdown(orderId: string, signal?: AbortSignal) {
    const raw = await bffRequest<ApiResponse<Record<string, unknown>>>(
        `/orders/${encodeURIComponent(orderId)}/payment`,
        { method: 'GET', signal },
    );
    return unwrap(raw);
}

export async function getOrderDelivery(orderId: string, signal?: AbortSignal) {
    const raw = await bffRequest<ApiResponse<Record<string, unknown>>>(
        `/orders/${encodeURIComponent(orderId)}/delivery`,
        { method: 'GET', signal },
    );
    return unwrap(raw);
}

export async function adminGetCommissionSettings(signal?: AbortSignal) {
    const raw = await bffRequest<ApiResponse<Record<string, unknown>>>(
        '/admin/settings/commission',
        { method: 'GET', signal },
    );
    return unwrap(raw);
}

export async function adminUpdateCommissionSettings(body: {
    rateBps?: number;
    deliveryFeeMinor?: number;
    reason?: string;
}) {
    const raw = await bffRequest<ApiResponse<Record<string, unknown>>>(
        '/admin/settings/commission',
        { method: 'PATCH', body: JSON.stringify(body) },
    );
    return unwrap(raw);
}

export async function adminListDeliveries(
    params: { status?: string; trackingNumber?: string; page?: number; limit?: number } = {},
    signal?: AbortSignal,
) {
    const qs = new URLSearchParams();
    if (params.status) qs.set('status', params.status);
    if (params.trackingNumber) qs.set('trackingNumber', params.trackingNumber);
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    const q = qs.toString();
    return bffRequest<Paginated<Record<string, unknown>>>(
        `/admin/deliveries${q ? `?${q}` : ''}`,
        { method: 'GET', signal },
    );
}

export async function adminAssignDelivery(
    deliveryId: string,
    body: {
        partnerName: string;
        partnerContact?: string;
        trackingNumber: string;
        deliveryNote?: string;
    },
) {
    const raw = await bffRequest<ApiResponse<Record<string, unknown>>>(
        `/admin/deliveries/${encodeURIComponent(deliveryId)}/assign`,
        { method: 'POST', body: JSON.stringify(body) },
    );
    return unwrap(raw);
}

export async function adminUpdateDeliveryStatus(
    deliveryId: string,
    body: {
        targetStatus: string;
        trackingNumber?: string;
        deliveryNote?: string;
        reason?: string;
    },
) {
    const raw = await bffRequest<ApiResponse<Record<string, unknown>>>(
        `/admin/deliveries/${encodeURIComponent(deliveryId)}/status`,
        { method: 'POST', body: JSON.stringify(body) },
    );
    return unwrap(raw);
}

// ─── Notifications (REST Polling) ─────────────────────────────────────────────

export async function listNotifications(
    params: { unreadOnly?: boolean; page?: number; limit?: number } = {},
    signal?: AbortSignal,
) {
    const qs = new URLSearchParams();
    if (params.unreadOnly !== undefined) qs.set('unreadOnly', String(params.unreadOnly));
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    const q = qs.toString();
    return bffRequest<Paginated<Record<string, unknown>> & { unreadCount?: number }>(
        `/notifications${q ? `?${q}` : ''}`,
        { method: 'GET', signal },
    );
}

export async function getUnreadNotificationCount(signal?: AbortSignal): Promise<{ unreadCount: number }> {
    const raw = await bffRequest<ApiResponse<{ unreadCount: number }>>(
        '/notifications/unread-count',
        { method: 'GET', signal },
    );
    return unwrap(raw);
}

export async function markNotificationRead(notificationId: string) {
    const raw = await bffRequest<ApiResponse<{ id: string; readAt: string | null }>>(
        `/notifications/${encodeURIComponent(notificationId)}/read`,
        { method: 'PATCH' },
    );
    return unwrap(raw);
}

export async function markAllNotificationsRead() {
    const raw = await bffRequest<ApiResponse<{ updatedCount: number }>>(
        '/notifications/read-all',
        { method: 'POST' },
    );
    return unwrap(raw);
}

// ─── Analytics & Sustainability ───────────────────────────────────────────────

export interface AnalyticsQuery {
    from?: string;
    to?: string;
    groupBy?: 'day' | 'month';
}

function buildAnalyticsQs(query: AnalyticsQuery = {}): string {
    const qs = new URLSearchParams();
    if (query.from) qs.set('from', query.from);
    if (query.to) qs.set('to', query.to);
    if (query.groupBy) qs.set('groupBy', query.groupBy);
    const s = qs.toString();
    return s ? `?${s}` : '';
}

export async function getFarmerAnalytics(query?: AnalyticsQuery, signal?: AbortSignal) {
    const raw = await bffRequest<ApiResponse<Record<string, unknown>>>(
        `/analytics/farmer${buildAnalyticsQs(query)}`,
        { method: 'GET', signal },
    );
    return unwrap(raw);
}

export async function getCustomerAnalytics(query?: AnalyticsQuery, signal?: AbortSignal) {
    const raw = await bffRequest<ApiResponse<Record<string, unknown>>>(
        `/analytics/customer${buildAnalyticsQs(query)}`,
        { method: 'GET', signal },
    );
    return unwrap(raw);
}

export async function getAdminAnalytics(query?: AnalyticsQuery, signal?: AbortSignal) {
    const raw = await bffRequest<ApiResponse<Record<string, unknown>>>(
        `/analytics/admin${buildAnalyticsQs(query)}`,
        { method: 'GET', signal },
    );
    return unwrap(raw);
}

export async function getSustainabilityAnalytics(query?: AnalyticsQuery, signal?: AbortSignal) {
    const raw = await bffRequest<ApiResponse<Record<string, unknown>>>(
        `/analytics/sustainability${buildAnalyticsQs(query)}`,
        { method: 'GET', signal },
    );
    return unwrap(raw);
}

// ─── AgriAI RAG, Recommendations & Preferences ────────────────────────────────

export async function getMyPreferences(signal?: AbortSignal) {
    const raw = await bffRequest<ApiResponse<Record<string, unknown>>>(
        '/preferences/me',
        { method: 'GET', signal },
    );
    return unwrap(raw);
}

export async function updateMyPreferences(body: {
    preferredCategories?: string[];
    preferredDivisions?: string[];
    maxPriceMinor?: number | null;
    searchHistoryOptIn?: boolean;
    clearSearchHistory?: boolean;
}) {
    const raw = await bffRequest<ApiResponse<Record<string, unknown>>>(
        '/preferences/me',
        { method: 'PATCH', body: JSON.stringify(body) },
    );
    return unwrap(raw);
}

export async function getCustomerRecommendations(
    params: { limit?: number; explain?: boolean } = {},
    signal?: AbortSignal,
) {
    const qs = new URLSearchParams();
    if (params.limit) qs.set('limit', String(params.limit));
    if (params.explain !== undefined) qs.set('explain', String(params.explain));
    const q = qs.toString();
    const raw = await bffRequest<ApiResponse<Record<string, unknown>>>(
        `/recommendations/customer${q ? `?${q}` : ''}`,
        { method: 'GET', signal },
    );
    return unwrap(raw);
}

export async function getFarmerRecommendations(
    params: { limit?: number; explain?: boolean } = {},
    signal?: AbortSignal,
) {
    const qs = new URLSearchParams();
    if (params.limit) qs.set('limit', String(params.limit));
    if (params.explain !== undefined) qs.set('explain', String(params.explain));
    const q = qs.toString();
    const raw = await bffRequest<ApiResponse<Record<string, unknown>>>(
        `/recommendations/farmer${q ? `?${q}` : ''}`,
        { method: 'GET', signal },
    );
    return unwrap(raw);
}

export async function createAiConversation(title?: string) {
    const raw = await bffRequest<ApiResponse<{ id: string; title: string }>>(
        '/ai/conversations',
        { method: 'POST', body: JSON.stringify(title ? { title } : {}) },
    );
    return unwrap(raw);
}

export async function listAiConversations(page = 1, limit = 20, signal?: AbortSignal) {
    return bffRequest<Paginated<Record<string, unknown>>>(
        `/ai/conversations?page=${page}&limit=${limit}`,
        { method: 'GET', signal },
    );
}

export async function getAiConversation(conversationId: string, page = 1, limit = 50, signal?: AbortSignal) {
    const raw = await bffRequest<ApiResponse<Record<string, unknown>>>(
        `/ai/conversations/${encodeURIComponent(conversationId)}?page=${page}&limit=${limit}`,
        { method: 'GET', signal },
    );
    return unwrap(raw);
}

export async function sendAiMessage(conversationId: string, message: string) {
    const raw = await bffRequest<ApiResponse<Record<string, unknown>>>(
        `/ai/conversations/${encodeURIComponent(conversationId)}/messages`,
        { method: 'POST', body: JSON.stringify({ message }) },
    );
    return unwrap(raw);
}

export async function deleteAiConversation(conversationId: string) {
    const raw = await bffRequest<ApiResponse<{ deleted: boolean; id: string }>>(
        `/ai/conversations/${encodeURIComponent(conversationId)}`,
        { method: 'DELETE' },
    );
    return unwrap(raw);
}
