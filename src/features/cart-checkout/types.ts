import type {
    ApiListingType,
    Money,
    PaymentStatus,
    Quantity,
} from '@/lib/api/contracts';

export interface CartListingItem {
    listingId: string;
    title?: string;
    cropName: string;
    variety?: string | null;
    farmerId: string;
    farmerName: string;
    farmId: string;
    farmName: string;
    listingType: ApiListingType;
    quantity: string;
    unit: string;
    unitPrice: Money;
    lineTotal: Money;
    availableQuantity: Quantity;
    expectedHarvestDate: string | null;
    availability: 'AVAILABLE' | 'OUT_OF_STOCK' | 'UNAVAILABLE';
    priceChanged?: boolean;
    previousUnitPrice?: Money | null;
    imageUrl?: string | null;
}

export interface CartFarmerGroup {
    farmerId: string;
    farmerName: string;
    farmName?: string;
    items: CartListingItem[];
    subtotal: Money;
}

export interface CartSummary {
    id: string;
    customerId: string;
    groups: CartFarmerGroup[];
    items: CartListingItem[];
    subtotal: Money;
    itemCount: number;
    hasUnavailableItems?: boolean;
    hasPriceChanges?: boolean;
}

export interface DeliveryAddress {
    id: string;
    recipient: string;
    phone: string;
    line1: string;
    line2?: string | null;
    city: string;
    district: string;
    postalCode: string;
    isDefault?: boolean;
}

export interface CreateAddressPayload {
    recipient: string;
    phone: string;
    line1: string;
    line2?: string;
    city: string;
    district: string;
    postalCode: string;
}

export interface CheckoutQuote {
    quoteId: string;
    addressId: string;
    groups: Array<{
        farmerId: string;
        farmerName: string;
        items: CartListingItem[];
        productSubtotal: Money;
        deliveryFee: Money;
    }>;
    productSubtotal: Money;
    deliveryFee: Money;
    finalTotal: Money;
    expiresAt: string;
}

export type CheckoutSessionState =
    | 'PENDING_PAYMENT'
    | 'COMPLETED'
    | 'FAILED'
    | 'EXPIRED'
    | 'CANCELLED';

export interface CheckoutCreatedOrderRef {
    id: string;
    farmerId: string;
    farmerName?: string;
    total: Money;
    status: string;
}

export interface CheckoutSession {
    checkoutId: string;
    state: CheckoutSessionState;
    paymentStatus: PaymentStatus;
    addressSnapshot: DeliveryAddress;
    productSubtotal: Money;
    deliveryFee: Money;
    finalTotal: Money;
    expiresAt: string;
    groups: CheckoutQuote['groups'];
    orders: CheckoutCreatedOrderRef[];
}

/**
 * Outcome of a simulated payment attempt.
 *
 * This is a request-level outcome, NOT the persisted backend `PaymentStatus`
 * enum. `SUCCESS` maps to the persisted status `PAID`; `FAIL` maps to `FAILED`.
 */
export type PaymentOutcome = 'SUCCESS' | 'FAIL';

export interface SimulatedPaymentResult {
    checkoutId: string;
    paymentId: string;
    /** Persisted backend payment status (PAID | FAILED | PENDING | ...). */
    paymentStatus: PaymentStatus;
    /** Request-level simulated outcome. */
    outcome: PaymentOutcome;
    state: CheckoutSessionState;
    orders: CheckoutCreatedOrderRef[];
    message?: string;
}
