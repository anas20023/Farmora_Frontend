export type EnrollableRole = 'FARMER' | 'CUSTOMER';

export type DomainAccountStatus = 'ACTIVE' | 'SUSPENDED';

export interface DomainUserProfile {
    id: string;
    authUserId: string;
    name: string;
    email: string;
    phone: string | null;
    role: EnrollableRole | 'ADMIN';
    status: DomainAccountStatus;
    profilePhotoId?: string | null;
    verificationStatus?: 'NONE' | 'PENDING' | 'APPROVED' | 'REJECTED' | string;
    createdAt?: string;
    updatedAt?: string;
}

export interface DomainMeResult {
    enrolled: boolean;
    enrollmentRequired: boolean;
    profile: DomainUserProfile | null;
}

export interface EnrollDomainPayload {
    role: EnrollableRole;
    phone: string;
}

export interface UpdateDomainProfilePayload {
    name?: string;
    phone?: string;
    profilePhotoId?: string | null;
}

export interface PendingEnrollment {
    role: EnrollableRole;
    phone: string;
}
