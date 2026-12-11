import type { MediaAsset } from '@/features/farms-plots';
import type { ApiListingType, Money, Quantity } from '@/lib/api/contracts';

export type ListingModerationStatus =
    | 'DRAFT'
    | 'PENDING_REVIEW'
    | 'APPROVED'
    | 'REJECTED'
    | 'SUSPENDED'
    | 'REMOVED';

export type ListingAvailabilityStatus =
    | 'AVAILABLE'
    | 'OUT_OF_STOCK'
    | 'UNAVAILABLE';

export interface FarmerListingRecord {
    id: string;
    cycleId: string;
    farmerId: string;
    farmId: string;
    farmName?: string;
    cropId?: string;
    cropName: string;
    category?: string;
    variety?: string | null;
    type: ApiListingType;
    priceMinor: number;
    unit: string;
    totalAllocated: string;
    reservedQty: string;
    soldQty: string;
    availableQty: string;
    expectedHarvestDate: string | null;
    description: string;
    images: MediaAsset[];
    moderationStatus: ListingModerationStatus;
    availability: ListingAvailabilityStatus;
    rejectionReason?: string | null;
    createdAt?: string;
    updatedAt?: string;
}

export interface CreateFarmerListingPayload {
    cycleId: string;
    type: ApiListingType;
    quantity: string;
    unit: string;
    price: number; // integer minor units (BDT * 100)
    expectedHarvestDate: string | null;
    description: string;
    imageUrls: string[];
}

export interface UpdateFarmerListingPayload {
    quantity?: string;
    price?: number;
    expectedHarvestDate?: string | null;
    description?: string;
    imageUrls?: string[];
}

export interface PublicCultivationProgressItem {
    id: string;
    stage: string;
    occurredAt: string;
    notes?: string | null;
    imageUrls?: string[];
}

export interface PublicListingReviewItem {
    id: string;
    authorName: string;
    rating: number;
    comment: string;
    createdAt: string;
}

export interface PublicListingDetail {
    id: string;
    title: string;
    cropName: string;
    botanicalName?: string | null;
    category: string;
    variety?: string | null;
    listingType: ApiListingType;
    availability: ListingAvailabilityStatus;
    unitPrice: Money;
    unit: string;
    availableQuantity: Quantity;
    totalAllocated?: Quantity;
    minOrderQuantity?: number;
    expectedHarvestDate: string | null;
    description: string;
    method?: string | null;
    organicCertified?: boolean;
    farm: {
        id: string;
        name: string;
        location: string;
        soilType?: string | null;
        verified: boolean;
    };
    farmer: {
        id: string;
        name: string;
        ratingAggregate: number | null;
        reviewsCount: number;
    };
    imageUrls: string[];
    publicCultivationEvents: PublicCultivationProgressItem[];
    reviewsSummary: {
        averageRating: number | null;
        totalReviews: number;
    };
    reviews: PublicListingReviewItem[];
}

export interface PublicMarketplaceQuery {
    q?: string;
    crop?: string;
    farm?: string;
    location?: string;
    minPrice?: number;
    maxPrice?: number;
    category?: string;
    method?: string;
    availability?: string;
    harvestFrom?: string;
    harvestTo?: string;
    minRating?: number;
    page?: number;
    limit?: number;
    sort?: string;
}
