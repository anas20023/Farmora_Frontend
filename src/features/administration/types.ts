import type { SystemRole } from '@/lib/api/contracts';

export type AdminAccountStatus = 'ACTIVE' | 'SUSPENDED';

export type VerificationTargetType = 'FARMER' | 'FARM';

export type VerificationReviewStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type ListingModerationStatus =
    | 'DRAFT'
    | 'PENDING_REVIEW'
    | 'APPROVED'
    | 'REJECTED'
    | 'SUSPENDED'
    | 'REMOVED';

export type ListingModerationAction =
    | 'APPROVE'
    | 'REJECT'
    | 'SUSPEND'
    | 'REMOVE';

export type DisputeStatus = 'OPEN' | 'IN_REVIEW' | 'RESOLVED';

export interface AdminDomainUser {
    id: string;
    authUserId: string;
    name: string;
    email: string;
    phone?: string | null;
    /** Canonical persisted role (`user` | `farmer` | `buyer` | `admin`). */
    role: SystemRole;
    status: AdminAccountStatus;
    createdAt: string;
}

export interface VerificationRequestItem {
    id: string;
    targetType: VerificationTargetType;
    targetId: string;
    targetName: string;
    farmerId: string;
    farmerName: string;
    location?: string | null;
    evidenceSummary?: string | null;
    evidenceUrls?: string[];
    status: VerificationReviewStatus;
    reason?: string | null;
    submittedAt: string;
}

export interface ModerationListingItem {
    id: string;
    title?: string;
    cropName: string;
    variety?: string | null;
    farmerId: string;
    farmerName: string;
    farmId: string;
    farmName: string;
    listingType: 'HARVESTED' | 'PREORDER' | string;
    priceMinor: number;
    unit: string;
    availableQuantity: string;
    moderationStatus: ListingModerationStatus;
    moderationReason?: string | null;
    expectedHarvestDate?: string | null;
    updatedAt: string;
}

export interface DisputeEventItem {
    id: string;
    actorId?: string;
    actorName?: string | null;
    actorRole?: SystemRole | string;
    status?: DisputeStatus | string;
    note?: string | null;
    createdAt: string;
}

export interface DisputeRecord {
    id: string;
    orderId: string;
    openedBy: string;
    openedByName?: string;
    openedByRole: SystemRole | string;
    reason: string;
    description: string;
    status: DisputeStatus;
    decision?: string | null;
    resolutionReason?: string | null;
    events?: DisputeEventItem[];
    createdAt: string;
    updatedAt?: string;
}

export interface AuditEventRecord {
    id: string;
    actorId: string;
    actorName?: string;
    action: string;
    target: string;
    reason?: string | null;
    requestId?: string | null;
    metadata?: Record<string, unknown> | null;
    createdAt: string;
}
