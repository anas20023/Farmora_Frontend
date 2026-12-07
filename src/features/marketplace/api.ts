import { bffRequest } from '@/lib/api/bff-client';
import type { ApiResponse, Paginated } from '@/lib/api/contracts';
import type {
    CreateFarmerListingPayload,
    FarmerListingRecord,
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

export async function getPublicMarketplaceListings(
    params?: PublicMarketplaceQuery,
    signal?: AbortSignal,
): Promise<Paginated<PublicListingDetail>> {
    const qs = new URLSearchParams();
    if (params) {
        for (const [key, value] of Object.entries(params)) {
            if (value !== undefined && value !== null && value !== '') {
                qs.set(key, String(value));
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
            data: raw,
            meta: {
                page: params?.page ?? 1,
                limit: params?.limit ?? 20,
                total: raw.length,
            },
        };
    }

    if (raw && typeof raw === 'object' && 'data' in raw) {
        const list = Array.isArray(raw.data) ? raw.data : [];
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
    return unwrap(raw);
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
    return Array.isArray(data) ? data : [];
}

export async function createFarmerListing(
    payload: CreateFarmerListingPayload,
): Promise<FarmerListingRecord> {
    const raw = await bffRequest<
        ApiResponse<FarmerListingRecord> | FarmerListingRecord
    >('/listings', {
        method: 'POST',
        body: JSON.stringify(payload),
    });
    return unwrap(raw);
}

export async function updateFarmerListing(
    listingId: string,
    payload: UpdateFarmerListingPayload,
): Promise<FarmerListingRecord> {
    const raw = await bffRequest<
        ApiResponse<FarmerListingRecord> | FarmerListingRecord
    >(`/listings/${encodeURIComponent(listingId)}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
    });
    return unwrap(raw);
}

export async function submitFarmerListing(
    listingId: string,
): Promise<FarmerListingRecord> {
    const raw = await bffRequest<
        ApiResponse<FarmerListingRecord> | FarmerListingRecord
    >(`/listings/${encodeURIComponent(listingId)}/submit`, {
        method: 'POST',
    });
    return unwrap(raw);
}

export async function unpublishFarmerListing(
    listingId: string,
): Promise<FarmerListingRecord> {
    const raw = await bffRequest<
        ApiResponse<FarmerListingRecord> | FarmerListingRecord
    >(`/listings/${encodeURIComponent(listingId)}/unpublish`, {
        method: 'POST',
    });
    return unwrap(raw);
}
