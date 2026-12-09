import type { Money, PaymentStatus } from '@/lib/api/contracts';

export interface RefundRecord {
    id: string;
    amount: Money;
    reason?: string | null;
    status: string;
    cancellationRequestId?: string | null;
    createdAt: string;
}

export interface PaymentAllocationRecord {
    id: string;
    orderId: string;
    farmerId: string;
    farmerName?: string | null;
    productSubtotal: Money;
    deliveryFee: Money;
    commissionRateBps: number;
    commissionAmount: Money;
    farmerAmount: Money;
    status: PaymentStatus;
    refundedAmount?: Money | null;
    refunds?: RefundRecord[];
    createdAt: string;
}

export interface PaymentSummaryRecord {
    id: string;
    checkoutId: string;
    status: PaymentStatus;
    amount: Money;
    refundedAmount?: Money | null;
    isSimulated: boolean;
    methodLabel?: string | null;
    allocations?: PaymentAllocationRecord[];
    createdAt: string;
    updatedAt?: string;
}

export interface OrderPaymentDetail {
    paymentId: string;
    checkoutId?: string;
    orderId: string;
    status: PaymentStatus;
    isSimulated: boolean;
    methodLabel?: string | null;
    productSubtotal: Money;
    deliveryFee: Money;
    total: Money;
    commissionRateBps: number;
    commissionAmount: Money;
    farmerAmount: Money;
    refundedAmount?: Money | null;
    refunds?: RefundRecord[];
    createdAt: string;
}

export interface CommissionSettingsRecord {
    rateBps: number;
    updatedAt?: string | null;
    updatedByName?: string | null;
}

export interface FarmerOrderRevenueRow {
    orderId: string;
    orderStatus: string;
    createdAt: string;
    customerName?: string | null;
    payment: OrderPaymentDetail | null;
    paymentLoadError?: string;
}
