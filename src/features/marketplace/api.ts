import { bffRequest } from '@/lib/api/bff-client';
import type { ApiListingType, ApiResponse, Paginated } from '@/lib/api/contracts';
import type {
    CreateFarmerListingPayload,
    FarmerListingRecord,
    ListingAvailabilityStatus,
    ListingModerationStatus,
    PublicListingDetail,
    PublicMarketplaceQuery,
    UpdateFarmerListingPayload,
} from './types';

function unwrap<T>(payload: ApiResponse<T> | T): T {
    if (
        payload &&
        typeof payload === 'object' &&
        'data' in payload &&
        payload.data !== undefined
    ) {
        return payload.data;
    }
    return payload as T;
}

function toMinor(price: unknown, priceMinor?: unknown): number {
    if (typeof priceMinor === 'number' && Number.isFinite(priceMinor)) {
        return priceMinor;
    }
    if (price && typeof price === 'object' && 'amountMinor' in price) {
        return Number((price as { amountMinor: unknown }).amountMinor) || 0;
    }
    const num = Number(price ?? 0);
    return Number.isFinite(num) ? Math.round(num * 100) : 0;
}

function mapListingType(rawType: unknown): ApiListingType {
    const s = String(rawType ?? 'IN_STOCK').toUpperCase();
    return s === 'PRE_ORDER' || s === 'PREORDER' ? 'PREORDER' : 'HARVESTED';
}

function mapModerationStatus(rawStatus: unknown): ListingModerationStatus {
    const s = String(rawStatus ?? 'DRAFT').toUpperCase();
    if (s === 'ACTIVE' || s === 'APPROVED' || s === 'SOLD_OUT') return 'APPROVED';
    if (s === 'PAUSED' || s === 'SUSPENDED') return 'SUSPENDED';
    if (s === 'REJECTED') return 'REJECTED';
    if (s === 'REMOVED' || s === 'EXPIRED') return 'REMOVED';
    if (s === 'PENDING_REVIEW') return 'PENDING_REVIEW';
    return 'DRAFT';
}

function normalizePublicListing(rawInput: unknown): PublicListingDetail {
    const raw = (rawInput && typeof rawInput === 'object' ? rawInput : {}) as Record<string, any>;
    const unit = String(raw.unit ?? raw.availableQuantity?.unit ?? 'unit');
    const availableValue =
        typeof raw.availableQuantity === 'object'
            ? String(raw.availableQuantity?.value ?? '0')
            : String(raw.availableQuantity ?? '0');

    const rawImages: any[] = Array.isArray(raw.images) ? raw.images : [];
    const imageUrls: string[] = Array.isArray(raw.imageUrls)
        ? raw.imageUrls
        : rawImages
              .map((img) => (typeof img === 'string' ? img : img?.imageUrl ?? img?.url))
              .filter((u): u is string => Boolean(u));

    const activities: any[] = Array.isArray(raw.publicCultivationEvents)
        ? raw.publicCultivationEvents
        : Array.isArray(raw.cultivation?.activities)
          ? raw.cultivation.activities
          : [];

    const avgRating =
        raw.reviewsSummary?.averageRating ??
        raw.reviewSummary?.averageRating ??
        raw.farmer?.ratingAggregate ??
        null;
    const totalReviews = Number(
        raw.reviewsSummary?.totalReviews ??
            raw.reviewSummary?.reviewCount ??
            raw.farmer?.reviewsCount ??
            0,
    );

    const statusStr = String(raw.status ?? 'ACTIVE').toUpperCase();
    const availability: ListingAvailabilityStatus =
        raw.availability ??
        (statusStr !== 'ACTIVE'
            ? 'UNAVAILABLE'
            : Number(availableValue) <= 0
              ? 'OUT_OF_STOCK'
              : 'AVAILABLE');

    return {
        id: String(raw.id ?? ''),
        title: String(raw.title ?? raw.crop?.name ?? 'Farm Produce'),
        cropName: String(raw.cropName ?? raw.crop?.name ?? raw.title ?? 'Produce'),
        botanicalName: raw.botanicalName ?? null,
        category: String(raw.category ?? raw.crop?.category ?? 'OTHER'),
        variety: raw.variety ?? raw.crop?.variety ?? null,
        listingType: mapListingType(raw.listingType),
        availability,
        unitPrice: {
            amountMinor: toMinor(raw.pricePerUnit ?? raw.unitPrice, raw.priceMinor),
            currency: 'BDT',
        },
        unit,
        availableQuantity: {
            value: availableValue,
            unit,
        },
        totalAllocated:
            raw.listedQuantity !== undefined
                ? { value: String(raw.listedQuantity), unit }
                : raw.totalAllocated,
        minOrderQuantity:
            raw.minimumOrderQuantity !== null && raw.minimumOrderQuantity !== undefined
                ? Number(raw.minimumOrderQuantity)
                : raw.minOrderQuantity,
        expectedHarvestDate: raw.expectedHarvestDate ?? null,
        description: String(raw.description ?? ''),
        method: raw.method ?? null,
        organicCertified: Boolean(raw.organicCertified),
        farm: {
            id: String(raw.farm?.id ?? ''),
            name: String(raw.farm?.name ?? 'Verified Farm'),
            location: String(raw.farm?.location ?? raw.farm?.locationName ?? 'Bangladesh'),
            soilType: raw.farm?.soilType ?? null,
            verified: raw.farm?.verified ?? true,
        },
        farmer: {
            id: String(raw.farmer?.id ?? ''),
            name: String(raw.farmer?.name ?? 'Verified Farmer'),
            ratingAggregate: avgRating !== null ? Number(avgRating) : null,
            reviewsCount: totalReviews,
        },
        imageUrls,
        publicCultivationEvents: activities.map((ev) => ({
            id: String(ev.id ?? ''),
            stage: String(ev.stage ?? ev.activityType ?? 'CULTIVATION'),
            occurredAt: String(ev.occurredAt ?? ev.activityDate ?? ''),
            notes: ev.notes ?? ev.description ?? null,
            imageUrls: Array.isArray(ev.imageUrls) ? ev.imageUrls : [],
        })),
        reviewsSummary: {
            averageRating: avgRating !== null ? Number(avgRating) : null,
            totalReviews,
        },
        reviews: Array.isArray(raw.reviews) ? raw.reviews : [],
    };
}

function normalizeFarmerListing(rawInput: unknown): FarmerListingRecord {
    const raw = (rawInput && typeof rawInput === 'object' ? rawInput : {}) as Record<string, any>;
    const rawImages: any[] = Array.isArray(raw.images) ? raw.images : [];
    const availableQty = String(raw.availableQty ?? raw.availableQuantity ?? '0');
    const statusStr = String(raw.status ?? raw.moderationStatus ?? 'DRAFT').toUpperCase();

    return {
        id: String(raw.id ?? ''),
        cycleId: String(raw.cycleId ?? raw.cropCycleId ?? ''),
        farmerId: String(raw.farmerId ?? raw.farmer?.id ?? ''),
        farmId: String(raw.farmId ?? raw.farm?.id ?? ''),
        farmName: raw.farmName ?? raw.farm?.name,
        cropId: raw.cropId ?? raw.crop?.id,
        cropName: String(raw.cropName ?? raw.crop?.name ?? raw.title ?? 'Produce'),
        category: raw.category ?? raw.crop?.category,
        variety: raw.variety ?? raw.crop?.variety ?? null,
        type: mapListingType(raw.type ?? raw.listingType),
        priceMinor: toMinor(raw.pricePerUnit ?? raw.unitPrice, raw.priceMinor),
        unit: String(raw.unit ?? 'kg'),
        totalAllocated: String(raw.totalAllocated ?? raw.listedQuantity ?? availableQty),
        reservedQty: String(raw.reservedQty ?? '0'),
        soldQty: String(raw.soldQty ?? '0'),
        availableQty,
        expectedHarvestDate: raw.expectedHarvestDate ?? null,
        description: String(raw.description ?? ''),
        images: rawImages.map((img) => ({
            mediaId: String(img.id ?? img.mediaId ?? ''),
            url: String(img.imageUrl ?? img.url ?? ''),
        })),
        moderationStatus: mapModerationStatus(raw.moderationStatus ?? raw.status),
        availability:
            raw.availability ??
            (statusStr === 'ACTIVE' && Number(availableQty) > 0
                ? 'AVAILABLE'
                : Number(availableQty) <= 0
                  ? 'OUT_OF_STOCK'
                  : 'UNAVAILABLE'),
        rejectionReason: raw.rejectionReason ?? null,
        createdAt: raw.createdAt,
        updatedAt: raw.updatedAt,
    };
}

export async function getPublicMarketplaceListings(
    params?: PublicMarketplaceQuery,
    signal?: AbortSignal,
): Promise<Paginated<PublicListingDetail>> {
    const qs = new URLSearchParams();
    if (params) {
        for (const [key, value] of Object.entries(params)) {
            if (value !== undefined && value !== null && value !== '') {
                const mappedKey = key === 'sort' ? 'sortBy' : key;
                qs.set(mappedKey, String(value));
            }
        }
    }
    const query = qs.toString();

    const raw = await bffRequest<
        | Paginated<PublicListingDetail>
        | ApiResponse<PublicListingDetail[]>
        | PublicListingDetail[]
    >(`/marketplace/listings${query ? `?${query}` : ''}`, {
        method: 'GET',
        signal,
    });

    if (Array.isArray(raw)) {
        return {
            data: raw.map(normalizePublicListing),
            meta: {
                page: params?.page ?? 1,
                limit: params?.limit ?? 20,
                total: raw.length,
            },
        };
    }

    if (raw && typeof raw === 'object' && 'data' in raw) {
        const list = Array.isArray(raw.data) ? raw.data.map(normalizePublicListing) : [];
        const meta =
            'meta' in raw && raw.meta
                ? raw.meta
                : {
                      page: params?.page ?? 1,
                      limit: params?.limit ?? 20,
                      total: list.length,
                  };
        return { data: list, meta };
    }

    return { data: [], meta: { page: 1, limit: 20, total: 0 } };
}

export async function getPublicMarketplaceListing(
    listingId: string,
    signal?: AbortSignal,
): Promise<PublicListingDetail> {
    const raw = await bffRequest<
        ApiResponse<PublicListingDetail> | PublicListingDetail
    >(`/marketplace/listings/${encodeURIComponent(listingId)}`, {
        method: 'GET',
        signal,
    });
    return normalizePublicListing(unwrap(raw));
}

export async function getMyFarmerListings(
    signal?: AbortSignal,
): Promise<FarmerListingRecord[]> {
    const raw = await bffRequest<
        ApiResponse<FarmerListingRecord[]> | FarmerListingRecord[]
    >('/listings', {
        method: 'GET',
        signal,
    });
    const data = unwrap(raw);
    return Array.isArray(data) ? data.map(normalizeFarmerListing) : [];
}

export async function createFarmerListing(
    payload: CreateFarmerListingPayload,
): Promise<FarmerListingRecord> {
    const backendPayload = {
        cropCycleId: payload.cycleId,
        title: payload.description?.slice(0, 80) || 'Farm Produce Listing',
        description: payload.description,
        listingType: payload.type === 'PREORDER' ? 'PRE_ORDER' : 'IN_STOCK',
        unit: payload.unit,
        pricePerUnit: (Number(payload.price) / 100).toFixed(2),
        listedQuantity: payload.quantity,
        availableQuantity: payload.quantity,
        images: payload.imageUrls.map((imageUrl, index) => ({
            imageUrl,
            sortOrder: index,
            isPrimary: index === 0,
        })),
        ...(payload.expectedHarvestDate
            ? { expectedHarvestDate: payload.expectedHarvestDate }
            : {}),
    };

    const raw = await bffRequest<
        ApiResponse<FarmerListingRecord> | FarmerListingRecord
    >('/listings', {
        method: 'POST',
        body: JSON.stringify(backendPayload),
    });
    return normalizeFarmerListing(unwrap(raw));
}

export async function updateFarmerListing(
    listingId: string,
    payload: UpdateFarmerListingPayload,
): Promise<FarmerListingRecord> {
    const backendPayload: Record<string, unknown> = {};
    if (payload.description !== undefined) backendPayload.description = payload.description;
    if (payload.quantity !== undefined) {
        backendPayload.listedQuantity = payload.quantity;
        backendPayload.availableQuantity = payload.quantity;
    }
    if (payload.price !== undefined) {
        backendPayload.pricePerUnit = (Number(payload.price) / 100).toFixed(2);
    }
    if (payload.expectedHarvestDate !== undefined) {
        backendPayload.expectedHarvestDate = payload.expectedHarvestDate;
    }
    if (payload.imageUrls !== undefined) {
        backendPayload.images = payload.imageUrls.map((imageUrl, index) => ({
            imageUrl,
            sortOrder: index,
            isPrimary: index === 0,
        }));
    }

    const raw = await bffRequest<
        ApiResponse<FarmerListingRecord> | FarmerListingRecord
    >(`/listings/${encodeURIComponent(listingId)}`, {
        method: 'PATCH',
        body: JSON.stringify(backendPayload),
    });
    return normalizeFarmerListing(unwrap(raw));
}

export async function submitFarmerListing(
    listingId: string,
): Promise<FarmerListingRecord> {
    const raw = await bffRequest<
        ApiResponse<FarmerListingRecord> | FarmerListingRecord
    >(`/listings/${encodeURIComponent(listingId)}/submit`, {
        method: 'POST',
    });
    return normalizeFarmerListing(unwrap(raw));
}

export async function unpublishFarmerListing(
    listingId: string,
): Promise<FarmerListingRecord> {
    const raw = await bffRequest<
        ApiResponse<FarmerListingRecord> | FarmerListingRecord
    >(`/listings/${encodeURIComponent(listingId)}/unpublish`, {
        method: 'POST',
    });
    return normalizeFarmerListing(unwrap(raw));
}
