import { bffRequest } from '@/lib/api/bff-client';
import type { ApiResponse, DomainRole, Paginated } from '@/lib/api/contracts';
import type {
    AdminAccountStatus,
    AdminDomainUser,
    AuditEventRecord,
    DisputeRecord,
    DisputeStatus,
    ListingModerationAction,
    ListingModerationStatus,
    ModerationListingItem,
    VerificationRequestItem,
    VerificationReviewStatus,
    VerificationTargetType,
} from './types';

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

function normalizePaginated<T>(
    payload: Paginated<T> | ApiResponse<T[]> | T[],
    page = 1,
    limit = 20,
): Paginated<T> {
    if (Array.isArray(payload)) {
        return { data: payload, meta: { page, limit, total: payload.length } };
    }
    if (payload && typeof payload === 'object' && 'data' in payload) {
        const list = Array.isArray(payload.data) ? payload.data : [];
        const meta =
            'meta' in payload && payload.meta
                ? payload.meta
                : { page, limit, total: list.length };
        return { data: list, meta };
    }
    return { data: [], meta: { page, limit, total: 0 } };
}

export async function getAdminDomainUsers(
    params?: {
        page?: number;
        limit?: number;
        role?: DomainRole | 'ALL';
        status?: AdminAccountStatus | 'ALL';
    },
    signal?: AbortSignal,
): Promise<Paginated<AdminDomainUser>> {
    const qs = new URLSearchParams();
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    if (params?.role && params.role !== 'ALL') qs.set('role', params.role);
    if (params?.status && params.status !== 'ALL') {
        qs.set('status', params.status);
    }
    const query = qs.toString();

    const raw = await bffRequest<
        Paginated<AdminDomainUser> | ApiResponse<AdminDomainUser[]> | AdminDomainUser[]
    >(`/admin/users${query ? `?${query}` : ''}`, { method: 'GET', signal });

    return normalizePaginated(raw, params?.page ?? 1, params?.limit ?? 20);
}

export async function updateAdminUserStatus(
    userId: string,
    payload: { status: AdminAccountStatus; reason: string },
): Promise<AdminDomainUser> {
    const raw = await bffRequest<ApiResponse<AdminDomainUser> | AdminDomainUser>(
        `/admin/users/${encodeURIComponent(userId)}/status`,
        {
            method: 'PATCH',
            body: JSON.stringify(payload),
        },
    );
    return unwrap(raw);
}

export async function updateAdminUserRole(
    userId: string,
    payload: { role: DomainRole; reason: string },
): Promise<AdminDomainUser> {
    const raw = await bffRequest<ApiResponse<AdminDomainUser> | AdminDomainUser>(
        `/admin/users/${encodeURIComponent(userId)}/role`,
        {
            method: 'PATCH',
            body: JSON.stringify(payload),
        },
    );
    return unwrap(raw);
}

export async function getAdminVerifications(
    params?: {
        type?: VerificationTargetType | 'ALL';
        status?: VerificationReviewStatus | 'ALL';
    },
    signal?: AbortSignal,
): Promise<VerificationRequestItem[]> {
    const qs = new URLSearchParams();
    qs.set(
        'type',
        params?.type === 'FARMER' ? 'farmer' : 'all',
    );
    if (params?.status) {
        qs.set('status', params.status);
    }
    qs.set('limit', '50');
    const query = qs.toString();

    const raw = await bffRequest<any>(
        `/admin/role-requests${query ? `?${query}` : ''}`,
        {
            method: 'GET',
            signal,
        },
    );

    const list: any[] = Array.isArray(raw?.data)
        ? raw.data
        : Array.isArray(raw)
          ? raw
          : [];

    return list.map((item) => {
        const typeUpper = String(item?.type ?? 'farmer').toUpperCase();
        const userName = String(item?.user?.name ?? item?.farmerName ?? 'Applicant');
        return {
            id: String(item?.profileId ?? item?.id ?? ''),
            targetType: (typeUpper === 'FARM' ? 'FARM' : 'FARMER') as VerificationTargetType,
            targetId: String(item?.profileId ?? item?.id ?? ''),
            targetName: userName,
            farmerId: String(item?.userId ?? item?.profileId ?? ''),
            farmerName: userName,
            location: item?.phone ?? null,
            evidenceSummary: item?.bio ?? null,
            evidenceUrls: [],
            status: (item?.verificationStatus ?? item?.status ?? 'PENDING') as VerificationReviewStatus,
            reason: item?.reason ?? null,
            submittedAt: String(item?.createdAt ?? new Date().toISOString()),
        };
    });
}

export async function resolveAdminVerification(
    verificationId: string,
    payload: { approve: boolean; reason: string; targetType?: string },
): Promise<VerificationRequestItem> {
    const roleType =
        String(payload.targetType ?? 'farmer').toLowerCase() === 'buyer'
            ? 'buyer'
            : 'farmer';
    const raw = await bffRequest<
        ApiResponse<VerificationRequestItem> | VerificationRequestItem
    >(
        `/admin/role-requests/${roleType}/${encodeURIComponent(verificationId)}`,
        {
            method: 'PATCH',
            body: JSON.stringify({
                status: payload.approve ? 'APPROVED' : 'REJECTED',
                reason: payload.reason,
            }),
        },
    );
    return unwrap(raw);
}

function normalizeModerationListing(item: any): ModerationListingItem {
    const farm = item?.cropCycle?.plot?.farm;
    const farmerUser = farm?.farmer?.user;
    const priceMinor =
        item?.priceMinor !== undefined && item?.priceMinor !== null
            ? Number(item.priceMinor)
            : Math.round((Number(item?.pricePerUnit ?? 0) || 0) * 100);

    return {
        ...item,
        id: String(item?.id ?? ''),
        title: String(item?.title ?? 'Untitled Listing'),
        cropName: String(
            item?.cropName ?? item?.cropCycle?.cropType?.name ?? item?.title ?? 'Crop',
        ),
        farmName: String(item?.farmName ?? farm?.name ?? 'Verified Farm'),
        farmerName: String(item?.farmerName ?? farmerUser?.name ?? 'Farmer'),
        listingType: item?.listingType ?? 'IN_STOCK',
        moderationStatus: String(
            item?.moderationStatus ?? item?.status ?? 'PENDING_REVIEW',
        ),
        priceMinor,
        unit: String(item?.unit ?? 'kg'),
        availableQuantity: String(item?.availableQuantity ?? '0'),
        expectedHarvestDate: item?.expectedHarvestDate
            ? String(item.expectedHarvestDate).slice(0, 10)
            : null,
        moderationReason: item?.moderationReason ?? null,
    };
}

export async function getAdminListings(
    params?: {
        status?: ListingModerationStatus | 'ALL';
        page?: number;
        limit?: number;
    },
    signal?: AbortSignal,
): Promise<Paginated<ModerationListingItem>> {
    const qs = new URLSearchParams();
    if (params?.status && params.status !== 'ALL') {
        const mappedStatus =
            params.status === 'APPROVED'
                ? 'ACTIVE'
                : params.status === 'SUSPENDED'
                  ? 'PAUSED'
                  : params.status;
        qs.set('status', mappedStatus);
    }
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const query = qs.toString();

    const raw = await bffRequest<
        | Paginated<ModerationListingItem>
        | ApiResponse<ModerationListingItem[]>
        | ModerationListingItem[]
    >(`/admin/listings${query ? `?${query}` : ''}`, {
        method: 'GET',
        signal,
    });

    const pageRes = normalizePaginated(raw, params?.page ?? 1, params?.limit ?? 20);
    return {
        ...pageRes,
        data: pageRes.data.map(normalizeModerationListing),
    };
}

export async function moderateAdminListing(
    listingId: string,
    payload: { action: ListingModerationAction; reason: string },
): Promise<ModerationListingItem> {
    const raw = await bffRequest<
        ApiResponse<ModerationListingItem> | ModerationListingItem
    >(`/admin/listings/${encodeURIComponent(listingId)}/moderate`, {
        method: 'POST',
        body: JSON.stringify(payload),
    });
    return normalizeModerationListing(unwrap(raw));
}

export async function getDisputes(
    params?: { status?: DisputeStatus | 'ALL' },
    signal?: AbortSignal,
): Promise<DisputeRecord[]> {
    const qs = new URLSearchParams();
    if (params?.status && params.status !== 'ALL') {
        qs.set('status', params.status);
    }
    const query = qs.toString();

    const raw = await bffRequest<
        Paginated<DisputeRecord> | ApiResponse<DisputeRecord[]> | DisputeRecord[]
    >(`/disputes${query ? `?${query}` : ''}`, {
        method: 'GET',
        signal,
    });
    return normalizePaginated(raw).data;
}

export async function createDispute(payload: {
    orderId: string;
    reason: string;
    description: string;
}): Promise<DisputeRecord> {
    const raw = await bffRequest<ApiResponse<DisputeRecord> | DisputeRecord>(
        '/disputes',
        {
            method: 'POST',
            body: JSON.stringify(payload),
        },
    );
    return unwrap(raw);
}

export async function getDisputeDetail(
    disputeId: string,
    signal?: AbortSignal,
): Promise<DisputeRecord> {
    const raw = await bffRequest<ApiResponse<DisputeRecord> | DisputeRecord>(
        `/disputes/${encodeURIComponent(disputeId)}`,
        {
            method: 'GET',
            signal,
        },
    );
    return unwrap(raw);
}

export async function resolveAdminDispute(
    disputeId: string,
    payload: { decision: string; reason: string },
): Promise<DisputeRecord> {
    const status =
        payload.decision === 'REJECTED'
            ? 'REJECTED'
            : payload.decision === 'UNDER_REVIEW'
              ? 'UNDER_REVIEW'
              : 'RESOLVED';

    const raw = await bffRequest<ApiResponse<DisputeRecord> | DisputeRecord>(
        `/admin/disputes/${encodeURIComponent(disputeId)}/resolve`,
        {
            method: 'POST',
            body: JSON.stringify({
                status,
                resolution: payload.reason,
            }),
        },
    );
    return unwrap(raw);
}

export async function getAdminAuditEvents(
    params?: { action?: string; page?: number; limit?: number },
    signal?: AbortSignal,
): Promise<Paginated<AuditEventRecord>> {
    const qs = new URLSearchParams();
    if (params?.action?.trim()) qs.set('action', params.action.trim());
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const query = qs.toString();

    const raw = await bffRequest<
        Paginated<AuditEventRecord> | ApiResponse<AuditEventRecord[]> | AuditEventRecord[]
    >(`/admin/audit${query ? `?${query}` : ''}`, {
        method: 'GET',
        signal,
    });
    return normalizePaginated(raw, params?.page ?? 1, params?.limit ?? 25);
}

export async function appendDisputeMessage(
    disputeId: string,
    message: string,
): Promise<unknown> {
    const raw = await bffRequest<ApiResponse<unknown> | unknown>(
        `/disputes/${encodeURIComponent(disputeId)}/messages`,
        {
            method: 'POST',
            body: JSON.stringify({ message }),
        },
    );
    return unwrap(raw);
}

export async function getAdminAiMetrics(
    params?: { from?: string; to?: string },
    signal?: AbortSignal,
): Promise<Record<string, any>> {
    const qs = new URLSearchParams();
    if (params?.from) qs.set('from', params.from);
    if (params?.to) qs.set('to', params.to);
    const query = qs.toString();
    const raw = await bffRequest<ApiResponse<Record<string, any>> | Record<string, any>>(
        `/admin/ai/metrics${query ? `?${query}` : ''}`,
        { method: 'GET', signal },
    );
    return unwrap(raw);
}

export interface AdminKnowledgeDoc {
    id: string;
    title: string;
    sourceUrl?: string | null;
    license?: string | null;
    scope: 'PUBLIC' | 'FARMER' | 'CUSTOMER' | 'ADMIN' | string;
    status?: 'PENDING' | 'APPROVED' | 'REVOKED' | 'FAILED' | string;
    approvalStatus?: 'PENDING' | 'APPROVED' | 'REVOKED' | 'FAILED' | string;
    content?: string;
    createdAt: string;
    updatedAt?: string;
}

export async function listAdminKnowledge(
    params?: { status?: string; scope?: string; page?: number; limit?: number },
    signal?: AbortSignal,
): Promise<Paginated<AdminKnowledgeDoc>> {
    const qs = new URLSearchParams();
    if (params?.status) qs.set('status', params.status);
    if (params?.scope) qs.set('scope', params.scope);
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const query = qs.toString();
    const raw = await bffRequest<
        Paginated<AdminKnowledgeDoc> | ApiResponse<AdminKnowledgeDoc[]> | AdminKnowledgeDoc[]
    >(`/admin/knowledge${query ? `?${query}` : ''}`, { method: 'GET', signal });
    return normalizePaginated(raw, params?.page ?? 1, params?.limit ?? 20);
}

export async function createAdminKnowledge(payload: {
    title: string;
    sourceUrl?: string | null;
    license?: string | null;
    scope?: 'PUBLIC' | 'FARMER' | 'CUSTOMER' | 'ADMIN';
    content: string;
}): Promise<AdminKnowledgeDoc> {
    const raw = await bffRequest<ApiResponse<AdminKnowledgeDoc> | AdminKnowledgeDoc>(
        '/admin/knowledge',
        {
            method: 'POST',
            body: JSON.stringify(payload),
        },
    );
    return unwrap(raw);
}

export async function approveAdminKnowledge(
    id: string,
    payload: { action: 'APPROVE' | 'REVOKE'; reason?: string },
): Promise<AdminKnowledgeDoc> {
    const raw = await bffRequest<ApiResponse<AdminKnowledgeDoc> | AdminKnowledgeDoc>(
        `/admin/knowledge/${encodeURIComponent(id)}/approve`,
        {
            method: 'POST',
            body: JSON.stringify(payload),
        },
    );
    return unwrap(raw);
}

export interface CommissionSettings {
    rateBps: number;
    deliveryFeeMinor: number;
    reason?: string | null;
    updatedAt?: string;
}

export async function getCommissionSettings(
    signal?: AbortSignal,
): Promise<CommissionSettings> {
    const raw = await bffRequest<ApiResponse<CommissionSettings> | CommissionSettings>(
        '/admin/settings/commission',
        { method: 'GET', signal },
    );
    return unwrap(raw);
}

export async function updateCommissionSettings(payload: {
    rateBps?: number;
    deliveryFeeMinor?: number;
    reason?: string;
}): Promise<CommissionSettings> {
    const raw = await bffRequest<ApiResponse<CommissionSettings> | CommissionSettings>(
        '/admin/settings/commission',
        {
            method: 'PATCH',
            body: JSON.stringify(payload),
        },
    );
    return unwrap(raw);
}

export interface AdminDeliveryRecord {
    id: string;
    orderId: string;
    status: string;
    partnerName?: string | null;
    partnerContact?: string | null;
    trackingNumber?: string | null;
    deliveryNote?: string | null;
    updatedAt?: string;
    createdAt?: string;
    order?: {
        id: string;
        orderNumber?: string;
        status?: string;
    };
}

export async function listAdminDeliveries(
    params?: { status?: string; trackingNumber?: string; page?: number; limit?: number },
    signal?: AbortSignal,
): Promise<Paginated<AdminDeliveryRecord>> {
    const qs = new URLSearchParams();
    if (params?.status) qs.set('status', params.status);
    if (params?.trackingNumber) qs.set('trackingNumber', params.trackingNumber);
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const query = qs.toString();
    const raw = await bffRequest<
        Paginated<AdminDeliveryRecord> | ApiResponse<AdminDeliveryRecord[]> | AdminDeliveryRecord[]
    >(`/admin/deliveries${query ? `?${query}` : ''}`, { method: 'GET', signal });
    return normalizePaginated(raw, params?.page ?? 1, params?.limit ?? 20);
}

export async function assignAdminDelivery(
    id: string,
    payload: {
        partnerName: string;
        partnerContact?: string;
        trackingNumber: string;
        deliveryNote?: string;
    },
): Promise<AdminDeliveryRecord> {
    const raw = await bffRequest<ApiResponse<AdminDeliveryRecord> | AdminDeliveryRecord>(
        `/admin/deliveries/${encodeURIComponent(id)}/assign`,
        {
            method: 'POST',
            body: JSON.stringify(payload),
        },
    );
    return unwrap(raw);
}

export async function updateAdminDeliveryStatus(
    id: string,
    payload: {
        targetStatus: string;
        trackingNumber?: string;
        deliveryNote?: string;
        reason?: string;
    },
): Promise<AdminDeliveryRecord> {
    const raw = await bffRequest<ApiResponse<AdminDeliveryRecord> | AdminDeliveryRecord>(
        `/admin/deliveries/${encodeURIComponent(id)}/status`,
        {
            method: 'POST',
            body: JSON.stringify(payload),
        },
    );
    return unwrap(raw);
}
