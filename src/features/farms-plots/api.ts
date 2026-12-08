import { bffRequest } from '@/lib/api/bff-client';
import type { ApiResponse } from '@/lib/api/contracts';
import type {
    CreateFarmPayload,
    CreatePlotPayload,
    FarmRecord,
    FarmerProfile,
    MediaAsset,
    MediaPurpose,
    PlotRecord,
    PublicFarmProfile,
    PublicFarmerProfile,
    UpdateFarmPayload,
    UpdateFarmerProfilePayload,
    UpdatePlotPayload,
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

export async function getMyFarmerProfile(
    signal?: AbortSignal,
): Promise<FarmerProfile> {
    const raw = await bffRequest<ApiResponse<FarmerProfile> | FarmerProfile>(
        '/farmer/me',
        { method: 'GET', signal },
    );
    return unwrap(raw);
}

export async function updateMyFarmerProfile(
    payload: UpdateFarmerProfilePayload,
): Promise<FarmerProfile> {
    const raw = await bffRequest<ApiResponse<FarmerProfile> | FarmerProfile>(
        '/farmer/me',
        {
            method: 'PATCH',
            body: JSON.stringify(payload),
        },
    );
    return unwrap(raw);
}

export async function getPublicFarmerProfile(
    farmerId: string,
    signal?: AbortSignal,
): Promise<PublicFarmerProfile> {
    const raw = await bffRequest<
        ApiResponse<PublicFarmerProfile> | PublicFarmerProfile
    >(`/public/farmers/${encodeURIComponent(farmerId)}`, {
        method: 'GET',
        signal,
    });
    return unwrap(raw);
}

export async function getMyFarms(signal?: AbortSignal): Promise<FarmRecord[]> {
    const raw = await bffRequest<ApiResponse<FarmRecord[]> | FarmRecord[]>(
        '/farmer/farms',
        { method: 'GET', signal },
    );
    const data = unwrap(raw);
    return Array.isArray(data) ? data : [];
}

export async function createFarm(
    payload: CreateFarmPayload,
): Promise<FarmRecord> {
    const raw = await bffRequest<ApiResponse<FarmRecord> | FarmRecord>(
        '/farmer/farms',
        {
            method: 'POST',
            body: JSON.stringify(payload),
        },
    );
    return unwrap(raw);
}

export async function getMyFarm(
    farmId: string,
    signal?: AbortSignal,
): Promise<FarmRecord> {
    const raw = await bffRequest<ApiResponse<FarmRecord> | FarmRecord>(
        `/farmer/farms/${encodeURIComponent(farmId)}`,
        { method: 'GET', signal },
    );
    return unwrap(raw);
}

export async function updateFarm(
    farmId: string,
    payload: UpdateFarmPayload,
): Promise<FarmRecord> {
    const raw = await bffRequest<ApiResponse<FarmRecord> | FarmRecord>(
        `/farmer/farms/${encodeURIComponent(farmId)}`,
        {
            method: 'PATCH',
            body: JSON.stringify(payload),
        },
    );
    return unwrap(raw);
}

export async function submitFarmVerification(
    farmId: string,
    notes?: string,
): Promise<{ status: string; message?: string }> {
    const raw = await bffRequest<
        ApiResponse<{ status: string; message?: string }> | { status: string; message?: string }
    >(`/farms/${encodeURIComponent(farmId)}/verification`, {
        method: 'POST',
        body: JSON.stringify(notes ? { notes } : {}),
    });
    return unwrap(raw);
}

export async function getPublicFarm(
    farmId: string,
    signal?: AbortSignal,
): Promise<PublicFarmProfile> {
    const raw = await bffRequest<
        ApiResponse<PublicFarmProfile> | PublicFarmProfile
    >(`/public/farms/${encodeURIComponent(farmId)}`, {
        method: 'GET',
        signal,
    });
    return unwrap(raw);
}

export async function getFarmPlots(
    farmId: string,
    signal?: AbortSignal,
): Promise<PlotRecord[]> {
    const raw = await bffRequest<ApiResponse<PlotRecord[]> | PlotRecord[]>(
        `/farmer/farms/${encodeURIComponent(farmId)}/plots`,
        { method: 'GET', signal },
    );
    const data = unwrap(raw);
    return Array.isArray(data) ? data : [];
}

export async function createFarmPlot(
    farmId: string,
    payload: CreatePlotPayload,
): Promise<PlotRecord> {
    const raw = await bffRequest<ApiResponse<PlotRecord> | PlotRecord>(
        `/farmer/farms/${encodeURIComponent(farmId)}/plots`,
        {
            method: 'POST',
            body: JSON.stringify(payload),
        },
    );
    return unwrap(raw);
}

export async function getPlot(
    plotId: string,
    signal?: AbortSignal,
): Promise<PlotRecord> {
    const raw = await bffRequest<ApiResponse<PlotRecord> | PlotRecord>(
        `/farmer/plots/${encodeURIComponent(plotId)}`,
        { method: 'GET', signal },
    );
    return unwrap(raw);
}

export async function updatePlot(
    plotId: string,
    payload: UpdatePlotPayload,
): Promise<PlotRecord> {
    const raw = await bffRequest<ApiResponse<PlotRecord> | PlotRecord>(
        `/farmer/plots/${encodeURIComponent(plotId)}`,
        {
            method: 'PATCH',
            body: JSON.stringify(payload),
        },
    );
    return unwrap(raw);
}

function mapBackendMediaPurpose(
    purpose: MediaPurpose,
): 'CROP_PROGRESS' | 'LISTING_IMAGE' | 'PROFILE' | 'GENERAL' {
    if (purpose === 'CROP_PROGRESS') return 'CROP_PROGRESS';
    if (purpose === 'LISTING_IMAGE') return 'LISTING_IMAGE';
    if (purpose === 'FARMER_AVATAR') return 'PROFILE';
    return 'GENERAL';
}

function fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            const result = typeof reader.result === 'string' ? reader.result : '';
            resolve(result);
        };
        reader.onerror = () => reject(new Error('Failed to read image file'));
        reader.readAsDataURL(file);
    });
}

export async function uploadMedia(
    file: File,
    purpose: MediaPurpose,
): Promise<MediaAsset> {
    const dataBase64 = await fileToBase64(file);
    const mimeType =
        file.type === 'image/png' || file.type === 'image/webp'
            ? file.type
            : 'image/jpeg';

    const raw = await bffRequest<
        ApiResponse<{
            fileId?: string;
            mediaId?: string;
            url: string;
            mimeType?: string;
            sizeBytes?: number;
            purpose?: string;
        }>
    >('/media/upload', {
        method: 'POST',
        body: JSON.stringify({
            filename: file.name,
            mimeType,
            purpose: mapBackendMediaPurpose(purpose),
            dataBase64,
        }),
    });

    const data = unwrap(raw);
    return {
        mediaId: data.fileId ?? data.mediaId ?? '',
        url: data.url,
        mimeType: data.mimeType ?? mimeType,
        sizeBytes: data.sizeBytes ?? file.size,
        purpose,
    };
}
