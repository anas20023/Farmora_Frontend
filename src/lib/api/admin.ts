/**
 * Farmora Admin API client
 * Base: process.env.NEXT_PUBLIC_API_BASE_URL/api/v1/admin
 *
 * Covers every route exposed by the backend admin router:
 *   GET    /admin/users
 *   GET    /admin/role-requests
 *   PATCH  /admin/role-requests/:type/:profileId
 *   PATCH  /admin/users/:userId/role
 *   POST   /admin/users/:userId/ban
 *   PATCH  /admin/farmers/:profileId/verification
 */

import { bffRequest } from './bff-client';

// ─── Shared enumerations ─────────────────────────────────────────────────────

export type SystemRole = 'user' | 'farmer' | 'buyer' | 'admin';
export type VerificationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type RoleRequestType = 'farmer' | 'buyer';
export type RoleRequestQueryStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'ALL';

// ─── GET /admin/users ────────────────────────────────────────────────────────

export interface AdminUser {
    id: string;
    name: string;
    email: string;
    image: string | null;
    username: string | null;
    role: SystemRole;
    wished_role: SystemRole | null;
    emailVerified: boolean;
    banned: boolean;
    bannedReason: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface GetUsersParams {
    page?: number;
    limit?: number;
    search?: string;
}

export interface GetUsersResponse {
    users: AdminUser[];
    total: number;
    page: number;
    limit: number;
}

interface ApiEnvelope<T> {
    success: boolean;
    data: T;
    message?: string;
}

function isApiEnvelope<T>(value: ApiEnvelope<T> | unknown): value is ApiEnvelope<T> {
    return Boolean(value && typeof value === 'object' && 'data' in value && 'success' in value);
}

export async function adminGetUsers(params?: GetUsersParams): Promise<GetUsersResponse> {
    const qs = new URLSearchParams();
    if (params?.page)   qs.set('page',   String(params.page));
    if (params?.limit)  qs.set('limit',  String(params.limit));
    if (params?.search) qs.set('search', params.search);
    const query = qs.toString();
    const raw = await bffRequest<ApiEnvelope<AdminUser[]> | GetUsersResponse>(
        `/admin/users${query ? `?${query}` : ''}`,
    );
    if (isApiEnvelope<AdminUser[]>(raw) && Array.isArray(raw.data)) {
        return {
            users: raw.data,
            total: raw.data.length,
            page: params?.page ?? 1,
            limit: params?.limit ?? raw.data.length,
        };
    }
    return raw as GetUsersResponse;
}

// ─── GET /admin/role-requests ────────────────────────────────────────────────

export interface FarmerProfile {
    id: string;
    farmName: string | null;
    location: string | null;
    phone: string | null;
    bio: string | null;
    verificationStatus: VerificationStatus;
    createdAt: string;
}

export interface BuyerProfile {
    id: string;
    companyName: string | null;
    phone: string | null;
    bio: string | null;
    verificationStatus: VerificationStatus;
    createdAt: string;
}

export interface RoleRequest {
    profileId: string;
    type: RoleRequestType;
    status: VerificationStatus;
    verificationStatus?: VerificationStatus;
    phone?: string | null;
    bio?: string | null;
    user: {
        id: string;
        name: string;
        email: string;
        image: string | null;
    };
    profile?: FarmerProfile | BuyerProfile;
    submittedAt: string;
    createdAt?: string;
}

export interface GetRoleRequestsParams {
    type?: RoleRequestType | 'all' | 'user';
    status?: RoleRequestQueryStatus;
    page?: number;
    limit?: number;
}

export interface GetRoleRequestsResponse {
    requests: RoleRequest[];
    total: number;
    page: number;
    limit: number;
}

interface BackendRoleRequestsEnvelope {
    success: boolean;
    data: Array<{
        type: RoleRequestType;
        profileId: string;
        userId: string;
        phone: string | null;
        bio: string | null;
        verificationStatus: VerificationStatus;
        verifiedAt: string | null;
        createdAt: string;
        updatedAt: string;
        user: {
            id: string;
            name: string;
            email: string;
            image?: string | null;
            role?: string | null;
            wished_role?: string | null;
            createdAt?: string;
        };
    }>;
    pagination?: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

export async function adminGetRoleRequests(
    params?: GetRoleRequestsParams,
): Promise<GetRoleRequestsResponse> {
    const qs = new URLSearchParams();
    if (params?.type)   qs.set('type',   params.type);
    if (params?.status) qs.set('status', params.status);
    if (params?.page)   qs.set('page',   String(params.page));
    if (params?.limit)  qs.set('limit',  String(params.limit));
    const query = qs.toString();

    const raw = await bffRequest<BackendRoleRequestsEnvelope | GetRoleRequestsResponse>(
        `/admin/role-requests${query ? `?${query}` : ''}`,
    );

    // Normalize backend response { success: true, data: [...], pagination: { total, ... } }
    if ('data' in raw && Array.isArray(raw.data)) {
        const requests: RoleRequest[] = raw.data.map((item) => ({
            profileId: item.profileId,
            type: item.type,
            status: item.verificationStatus,
            verificationStatus: item.verificationStatus,
            phone: item.phone,
            bio: item.bio,
            submittedAt: item.createdAt,
            createdAt: item.createdAt,
            user: {
                id: item.user.id,
                name: item.user.name,
                email: item.user.email,
                image: item.user.image ?? null,
            },
            profile: {
                id: item.profileId,
                farmName: null,
                location: null,
                companyName: null,
                phone: item.phone,
                bio: item.bio,
                verificationStatus: item.verificationStatus,
                createdAt: item.createdAt,
            },
        }));

        return {
            requests,
            total: raw.pagination?.total ?? requests.length,
            page: raw.pagination?.page ?? (params?.page || 1),
            limit: raw.pagination?.limit ?? (params?.limit || 10),
        };
    }

    return raw as GetRoleRequestsResponse;
}

// ─── PATCH /admin/role-requests/:type/:profileId ─────────────────────────────

export interface ReviewRoleRequestBody {
    status?: 'APPROVED' | 'REJECTED';
    action?: 'APPROVE' | 'REJECT';
    reason?: string;
    rejectionReason?: string;
}

export interface ReviewRoleRequestResponse {
    message: string;
    profileId?: string;
    status?: VerificationStatus;
    data?: unknown;
}

export async function adminReviewRoleRequest(
    type: RoleRequestType,
    profileId: string,
    body: ReviewRoleRequestBody,
): Promise<ReviewRoleRequestResponse> {
    const action = body.action || (body.status === 'APPROVED' ? 'APPROVE' : 'REJECT');
    const rejectionReason = body.rejectionReason || body.reason;

    const raw = await bffRequest<ApiEnvelope<ReviewRoleRequestResponse> | ReviewRoleRequestResponse>(
        `/admin/role-requests/${type}/${profileId}`,
        {
            method: 'PATCH',
            body: JSON.stringify({
                action,
                status: body.status || (action === 'APPROVE' ? 'APPROVED' : 'REJECTED'),
                rejectionReason,
                reason: rejectionReason,
            }),
        },
    );
    return isApiEnvelope<ReviewRoleRequestResponse>(raw) ? raw.data : raw as ReviewRoleRequestResponse;
}

// ─── PATCH /admin/users/:userId/role ────────────────────────────────────────

export interface UpdateUserRoleBody {
    role: SystemRole;
}

export interface UpdateUserRoleResponse {
    message: string;
    userId: string;
    role: SystemRole;
}

export async function adminUpdateUserRole(
    userId: string,
    body: UpdateUserRoleBody,
): Promise<UpdateUserRoleResponse> {
    const raw = await bffRequest<ApiEnvelope<UpdateUserRoleResponse> | UpdateUserRoleResponse>(`/admin/users/${userId}/role`, {
        method: 'PATCH',
        body: JSON.stringify(body),
    });
    return isApiEnvelope<UpdateUserRoleResponse>(raw) ? raw.data : raw as UpdateUserRoleResponse;
}

// ─── POST /admin/users/:userId/ban ──────────────────────────────────────────

export interface BanUserBody {
    banned: boolean;
    reason?: string;
}

export interface BanUserResponse {
    message: string;
    userId: string;
    banned: boolean;
}

export async function adminBanUser(
    userId: string,
    body: BanUserBody,
): Promise<BanUserResponse> {
    const raw = await bffRequest<ApiEnvelope<BanUserResponse> | BanUserResponse>(`/admin/users/${userId}/ban`, {
        method: 'POST',
        body: JSON.stringify(body),
    });
    return isApiEnvelope<BanUserResponse>(raw) ? raw.data : raw as BanUserResponse;
}

// ─── PATCH /admin/farmers/:profileId/verification ───────────────────────────

export interface VerifyFarmerBody {
    status: VerificationStatus;
}

export interface VerifyFarmerResponse {
    message: string;
    profileId: string;
    status: VerificationStatus;
}

export async function adminVerifyFarmer(
    profileId: string,
    body: VerifyFarmerBody,
): Promise<VerifyFarmerResponse> {
    const raw = await bffRequest<ApiEnvelope<VerifyFarmerResponse> | VerifyFarmerResponse>(
        `/admin/farmers/${profileId}/verification`,
        { method: 'PATCH', body: JSON.stringify(body) },
    );
    return isApiEnvelope<VerifyFarmerResponse>(raw) ? raw.data : raw as VerifyFarmerResponse;
}

