import type {
    ApiListingType,
    DeliveryStatus,
    Money,
    OrderAction,
    OrderStatus,
    PaymentStatus,
} from '@/lib/api/contracts';

export interface OrderReviewSnapshot {
    id: string;
    rating: number;
    title?: string | null;
    comment?: string | null;
    status: 'PENDING' | 'PUBLISHED' | 'HIDDEN' | 'REMOVED' | string;
    direction?: 'BUYER_TO_FARMER' | 'FARMER_TO_BUYER' | string;
    reviewerId?: string;
    removalReason?: string | null;
    createdAt: string;
    updatedAt?: string | null;
}

export interface OrderLineItem {
    id: string;
    listingId: string;
    cropName: string;
    variety?: string | null;
    listingType: ApiListingType;
    quantity: string;
    unit: string;
    unitPrice: Money;
    lineTotal: Money;
    expectedHarvestDate?: string | null;
    harvestConfirmed?: boolean;
    canReview?: boolean;
    /**
     * Whether the CURRENT VIEWER (farmer) may rate the buyer on this item.
     * The server decides this; the UI only renders what it is told.
     */
    canReviewBuyer?: boolean;
    review?: OrderReviewSnapshot | null;
    /**
     * The reviews on this item that the CURRENT VIEWER is allowed to read.
     * The backend already filters out another party's private review content.
     */
    reviews?: OrderReviewSnapshot[];
}

export interface OrderStatusEventItem {
    id: string;
    /** Recorded status payload, NOT necessarily a canonical OrderStatus. */
    status: OrderStatus | string;
    reason?: string | null;
    actorRole?: string;
    occurredAt: string;
}

export interface CancellationRequestItem {
    id: string;
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    reason: string;
    resolutionReason?: string | null;
    requestedAt: string;
    resolvedAt?: string | null;
}

export interface OrderDisputeSummary {
    id: string;
    status: string;
    reason: string;
    decision?: string | null;
}

export interface OrderListRecord {
    id: string;
    checkoutId?: string;
    farmerId: string;
    farmerName?: string;
    customerId: string;
    customerName?: string;
    status: OrderStatus;
    paymentStatus: PaymentStatus;
    deliveryStatus: DeliveryStatus;
    total: Money;
    itemCount?: number;
    listingTypes?: ApiListingType[];
    shortageFlagged?: boolean;
    createdAt: string;
    allowedActions: OrderAction[];
}

export interface OrderDetailRecord extends OrderListRecord {
    productSubtotal: Money;
    deliveryFee: Money;
    addressSnapshot: {
        id: string;
        recipient: string;
        phone: string;
        line1: string;
        line2?: string | null;
        city: string;
        district: string;
        postalCode: string;
    };
    items: OrderLineItem[];
    history: OrderStatusEventItem[];
    cancellationRequest?: CancellationRequestItem | null;
    canRateFarmer?: boolean;
    farmerRating?: OrderReviewSnapshot | null;
    dispute?: OrderDisputeSummary | null;
    /**
     * ISO timestamp of the buyer-confirmed delivery receipt, or null when the
     * buyer has not acknowledged the delivery yet.
     */
    deliveryConfirmedAt?: string | null;
    /** Auth user id of the buyer who confirmed the receipt (audit field). */
    deliveryConfirmedById?: string | null;
    /**
     * Whether the CURRENT VIEWER may confirm the delivery receipt right now.
     * The server decides this; the UI must not guess it.
     */
    canConfirmDelivery?: boolean;
}
