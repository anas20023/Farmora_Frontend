import type {
    ApiListingType,
    DeliveryStatus,
    Money,
    OrderStatus,
    PaymentStatus,
} from '@/lib/api/contracts';
import type { DeliveryAddress } from '@/features/cart-checkout';

export interface OrderReviewSnapshot {
    id: string;
    rating: number;
    comment?: string | null;
    status: 'VISIBLE' | 'REMOVED';
    removalReason?: string | null;
    createdAt: string;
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
    review?: OrderReviewSnapshot | null;
}

export interface OrderStatusEventItem {
    id: string;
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
    allowedActions: string[];
}

export interface OrderDetailRecord extends OrderListRecord {
    productSubtotal: Money;
    deliveryFee: Money;
    addressSnapshot: DeliveryAddress;
    items: OrderLineItem[];
    history: OrderStatusEventItem[];
    cancellationRequest?: CancellationRequestItem | null;
    canRateFarmer?: boolean;
    farmerRating?: OrderReviewSnapshot | null;
    dispute?: OrderDisputeSummary | null;
}
