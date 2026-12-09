import type { DeliveryStatus } from '@/lib/api/contracts';

export interface DeliveryPartnerRecord {
    id: string;
    name: string;
    contact: string;
    active: boolean;
    createdAt?: string;
}

export interface CreateDeliveryPartnerPayload {
    name: string;
    contact: string;
    active: boolean;
}

export interface DeliveryEventRecord {
    id: string;
    status: DeliveryStatus | string;
    note?: string | null;
    reason?: string | null;
    actorName?: string | null;
    actorRole?: string | null;
    occurredAt: string;
}

export interface OrderDeliveryRecord {
    id: string;
    orderId: string;
    status: DeliveryStatus;
    partnerId?: string | null;
    partnerName?: string | null;
    partnerContact?: string | null;
    recipient?: string | null;
    phone?: string | null;
    line1?: string | null;
    city?: string | null;
    district?: string | null;
    events: DeliveryEventRecord[];
    updatedAt?: string;
}

export interface AdminDeliveryRecord {
    id: string;
    orderId: string;
    orderStatus?: string;
    customerName?: string | null;
    farmerName?: string | null;
    city?: string | null;
    district?: string | null;
    status: DeliveryStatus;
    partnerId?: string | null;
    partnerName?: string | null;
    updatedAt: string;
    allowedActions?: string[];
}
