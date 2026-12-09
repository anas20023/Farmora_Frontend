import { bffRequest } from './bff-client';

export type ApplicableRole = 'farmer' | 'buyer';
export type RoleApplicationStatus =
    | 'NONE'
    | 'PENDING'
    | 'APPROVED'
    | 'REJECTED'
    | string;

export interface RoleApplicationInput {
    wished_role: ApplicableRole;
    phone: string;
    bio?: string | null;
}

export interface RoleApplicationDetails {
    verificationStatus?: RoleApplicationStatus;
    phone?: string;
    bio?: string | null;
    [key: string]: unknown;
}

export interface RoleApplicationResponse {
    currentRole: string;
    wishedRole?: ApplicableRole | null;
    applicationStatus: RoleApplicationStatus;
    profileDetails: RoleApplicationDetails | null;
}

interface ApiEnvelope<T> {
    success: boolean;
    data: T;
}

function unwrap<T>(value: ApiEnvelope<T> | T): T {
    return value && typeof value === 'object' && 'data' in value
        ? (value as ApiEnvelope<T>).data
        : value;
}

export async function submitRoleApplication(input: RoleApplicationInput) {
    const raw = await bffRequest<ApiEnvelope<RoleApplicationResponse> | RoleApplicationResponse>('/users/apply-role', {
        method: 'POST',
        body: JSON.stringify(input),
    });
    return unwrap(raw);
}

export async function getRoleApplicationStatus() {
    const raw = await bffRequest<ApiEnvelope<RoleApplicationResponse> | RoleApplicationResponse>('/users/role-application');
    return unwrap(raw);
}
