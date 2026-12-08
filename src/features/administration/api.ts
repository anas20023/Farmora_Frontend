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
    if (params?.type && params.type !== 'ALL') qs.set('type', params.type);
    if (params?.status && params.status !== 'ALL') {
        qs.set('status', params.status);
    }
    const query = qs.toString();

    const raw = await bffRequest<
        | Paginated<VerificationRequestItem>
        | ApiResponse<VerificationRequestItem[]>
        | VerificationRequestItem[]
    >(`/admin/verifications${query ? `?${query}` : ''}`, {
        method: 'GET',
        signal,
    });

    return normalizePaginated(raw).data;
}

export async function resolveAdminVerification(
    verificationId: string,
    payload: { approve: boolean; reason: string },
): Promise<VerificationRequestItem> {
    const raw = await bffRequest<
        ApiResponse<VerificationRequestItem> | VerificationRequestItem
    >(`/admin/verifications/${encodeURIComponent(verificationId)}/resolve`, {
        method: 'POST',
        body: JSON.stringify(payload),
    });
    return unwrap(raw);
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

    return normalizePaginated(raw, params?.page ?? 1, params?.limit ?? 20);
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
    return unwrap(raw);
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
