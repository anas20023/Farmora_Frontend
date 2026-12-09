export type NotificationViewerRole = 'buyer' | 'farmer' | 'admin';

export type NotificationEntityType =
    | 'ORDER'
    | 'PAYMENT'
    | 'DELIVERY'
    | 'HARVEST'
    | 'CROP_CYCLE'
    | 'LISTING'
    | 'DISPUTE'
    | 'REVIEW'
    | 'VERIFICATION'
    | 'AI_RECOMMENDATION'
    | string;

export interface NotificationRecord {
    id: string;
    recipientId?: string;
    type: string;
    title: string;
    message: string;
    entityType?: NotificationEntityType | null;
    entityId?: string | null;
    entityRef?: string | null;
    readAt: string | null;
    createdAt: string;
}

export interface UnreadCountResponse {
    count: number;
}
