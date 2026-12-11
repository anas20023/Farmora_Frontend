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

function normalizeAreaUnitUpper(unit: unknown): FarmRecord['areaUnit'] {
    const u = String(unit ?? 'ACRE').toUpperCase();
    if (u === 'M2' || u === 'DECIMAL' || u === 'ACRE' || u === 'HECTARE' || u === 'BIGHA') {
        return u;
    }
    return 'ACRE';
}

function normalizePlotRecord(rawInput: unknown): PlotRecord {
    const p = (rawInput && typeof rawInput === 'object' ? rawInput : {}) as Record<string, any>;
    const cycles: any[] = Array.isArray(p.cropCycles) ? p.cropCycles : [];
    const activeCycle = cycles.find((c) => c.status === 'ACTIVE') ?? cycles[0] ?? null;

    const images = normalizeMediaAssets(p.images, p.id);
    return {
        id: String(p.id ?? ''),
        farmId: String(p.farmId ?? ''),
        code: String(p.code ?? p.name ?? ''),
        areaM2: Number(p.areaM2 ?? p.areaSqm ?? 0) || 0,
        area: p.area ?? undefined,
        areaUnit: normalizeAreaUnitUpper(p.areaUnit),
        status: (p.status ?? (activeCycle ? 'ACTIVE' : 'IDLE')) as PlotRecord['status'],
        images,
        currentCycle: activeCycle
            ? {
                  id: String(activeCycle.id ?? ''),
                  cropName: String(activeCycle.cropType?.name ?? activeCycle.name ?? 'Crop'),
                  variety: activeCycle.cropType?.variety ?? null,
                  stage: String(activeCycle.currentStage ?? 'LAND_PREPARATION'),
                  plantingDate: String(activeCycle.plantingDate ?? '').slice(0, 10),
                  expectedHarvestDate: String(activeCycle.expectedHarvestDate ?? '').slice(0, 10),
              }
            : p.currentCycle ?? null,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
    };
}

function normalizeMediaAssets(rawImages: unknown, ownerId: unknown): MediaAsset[] {
    return (Array.isArray(rawImages) ? rawImages : [])
        .map((raw, index) => {
            const image = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
            return {
                mediaId: String(image.mediaId ?? image.id ?? `${String(ownerId)}-${index}`),
                url: String(image.url ?? image.imageUrl ?? ''),
            };
        })
        .filter((image) => image.url);
}

function normalizeFarmRecord(rawInput: unknown): FarmRecord {
    const f = (rawInput && typeof rawInput === 'object' ? rawInput : {}) as Record<string, any>;
    const areaSummary = (f.areaSummary ?? {}) as Record<string, any>;
    const plots: any[] = Array.isArray(f.plots) ? f.plots : [];
    const statusStr = String(f.verificationStatus ?? f.status ?? 'ACTIVE').toUpperCase();
    const verificationStatus: FarmRecord['verificationStatus'] =
        statusStr === 'ACTIVE' || statusStr === 'APPROVED'
            ? 'APPROVED'
            : statusStr === 'PENDING' || statusStr === 'REJECTED'
              ? (statusStr as FarmRecord['verificationStatus'])
              : 'NONE';

    return {
        id: String(f.id ?? ''),
        farmerId: String(f.farmerId ?? ''),
        name: String(f.name ?? ''),
        location: String(f.location ?? f.locationName ?? f.address ?? ''),
        areaM2: Number(f.areaM2 ?? areaSummary.totalAreaSqm ?? 0) || 0,
        area: f.area ?? f.totalArea ?? undefined,
        areaUnit: normalizeAreaUnitUpper(f.areaUnit),
        soilType: String(f.soilType ?? ''),
        description: String(f.description ?? ''),
        availableCrops: Array.isArray(f.availableCrops) ? f.availableCrops : [],
        images: normalizeMediaAssets(f.images, f.id),
        imageUrls: normalizeMediaAssets(f.images, f.id).map((image) => image.url),
        verificationStatus,
        rejectionReason: f.rejectionReason ?? null,
        plotsCount: f.plotsCount ?? plots.length,
        allocatedPlotAreaM2: Number(f.allocatedPlotAreaM2 ?? areaSummary.allocatedPlotsSqm ?? 0) || 0,
        remainingAreaM2: Number(f.remainingAreaM2 ?? areaSummary.remainingAreaSqm ?? 0) || 0,
        createdAt: f.createdAt,
        updatedAt: f.updatedAt,
    };
}

function normalizeFarmerProfile(rawInput: unknown): FarmerProfile {
    const p = (rawInput && typeof rawInput === 'object' ? rawInput : {}) as Record<string, any>;
    return {
        id: String(p.id ?? ''),
        userId: String(p.userId ?? ''),
        name: String(p.name ?? p.user?.name ?? ''),
        profilePhotoId: p.profilePhotoId ?? null,
        profilePhotoUrl: p.profilePhotoUrl ?? p.user?.image ?? null,
        contact: p.contact ?? p.phone ?? null,
        description: p.description ?? p.bio ?? null,
        experience: p.experience ?? null,
        practices: p.practices ?? null,
        location: p.location ?? null,
        verificationStatus: (p.verificationStatus ?? 'PENDING') as FarmerProfile['verificationStatus'],
        ratingAverage: p.ratingAverage ?? null,
        reviewsCount: p.reviewsCount ?? 0,
        updatedAt: p.updatedAt,
    };
}

function normalizePublicFarm(rawInput: unknown): PublicFarmProfile {
    const f = (rawInput && typeof rawInput === 'object' ? rawInput : {}) as Record<string, any>;
    const areaSummary = (f.areaSummary ?? {}) as Record<string, any>;
    return {
        id: String(f.id ?? ''),
        farmerId: String(f.farmerId ?? f.farmer?.id ?? ''),
        farmerName: f.farmerName ?? f.farmer?.name,
        name: String(f.name ?? ''),
        location: String(f.location ?? f.locationName ?? ''),
        areaM2: Number(f.areaM2 ?? areaSummary.totalAreaSqm ?? 0) || 0,
        soilType: String(f.soilType ?? ''),
        description: String(f.description ?? ''),
        images: Array.isArray(f.images) ? f.images : [],
        verificationStatus: (f.verificationStatus ?? 'APPROVED') as PublicFarmProfile['verificationStatus'],
        publishedCrops: Array.isArray(f.publishedCrops) ? f.publishedCrops : [],
    };
}

function normalizePublicFarmer(rawInput: unknown): PublicFarmerProfile {
    const f = (rawInput && typeof rawInput === 'object' ? rawInput : {}) as Record<string, any>;
    const farms: any[] = Array.isArray(f.farms) ? f.farms : [];
    return {
        id: String(f.id ?? ''),
        name: String(f.name ?? ''),
        profilePhotoUrl: f.profilePhotoUrl ?? f.image ?? null,
        location: f.location ?? null,
        description: f.description ?? f.bio ?? null,
        experience: f.experience ?? null,
        practices: f.practices ?? null,
        verificationStatus: (f.verificationStatus ?? 'APPROVED') as PublicFarmerProfile['verificationStatus'],
        ratingAverage: f.ratingAverage ?? null,
        reviewsCount: f.reviewsCount ?? 0,
        farms: farms.map((fm) => ({
            id: String(fm.id ?? ''),
            name: String(fm.name ?? ''),
            location: String(fm.location ?? fm.locationName ?? ''),
            areaM2: Number(fm.areaM2 ?? fm.areaSummary?.totalAreaSqm ?? 0) || 0,
            soilType: String(fm.soilType ?? ''),
        })),
    };
}

export async function getMyFarmerProfile(
    signal?: AbortSignal,
): Promise<FarmerProfile> {
    const raw = await bffRequest<ApiResponse<FarmerProfile> | FarmerProfile>(
        '/farmer/me',
        { method: 'GET', signal },
    );
    return normalizeFarmerProfile(unwrap(raw));
}

export async function updateMyFarmerProfile(
    payload: UpdateFarmerProfilePayload,
): Promise<FarmerProfile> {
    const backendPayload = {
        ...(payload.description !== undefined ? { bio: payload.description } : {}),
        ...(payload.contact !== undefined ? { phone: payload.contact } : {}),
    };
    const raw = await bffRequest<ApiResponse<FarmerProfile> | FarmerProfile>(
        '/farmer/me',
        {
            method: 'PATCH',
            body: JSON.stringify(backendPayload),
        },
    );
    return normalizeFarmerProfile(unwrap(raw));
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
    return normalizePublicFarmer(unwrap(raw));
}

export async function getMyFarms(signal?: AbortSignal): Promise<FarmRecord[]> {
    const raw = await bffRequest<ApiResponse<FarmRecord[]> | FarmRecord[]>(
        '/farmer/farms',
        { method: 'GET', signal },
    );
    const data = unwrap(raw);
    return Array.isArray(data) ? data.map(normalizeFarmRecord) : [];
}

export async function createFarm(
    payload: CreateFarmPayload,
): Promise<FarmRecord> {
    const backendPayload = {
        name: payload.name,
        locationName: payload.location,
        totalArea: String(payload.area),
        areaUnit: payload.areaUnit.toLowerCase(),
        soilType: payload.soilType,
        description: payload.description,
        imageUrls: payload.imageUrls,
    };
    const raw = await bffRequest<ApiResponse<FarmRecord> | FarmRecord>(
        '/farmer/farms',
        {
            method: 'POST',
            body: JSON.stringify(backendPayload),
        },
    );
    return normalizeFarmRecord(unwrap(raw));
}

export async function getMyFarm(
    farmId: string,
    signal?: AbortSignal,
): Promise<FarmRecord> {
    const raw = await bffRequest<ApiResponse<FarmRecord> | FarmRecord>(
        `/farmer/farms/${encodeURIComponent(farmId)}`,
        { method: 'GET', signal },
    );
    return normalizeFarmRecord(unwrap(raw));
}

export async function updateFarm(
    farmId: string,
    payload: UpdateFarmPayload,
): Promise<FarmRecord> {
    const backendPayload: Record<string, unknown> = {};
    if (payload.name !== undefined) backendPayload.name = payload.name;
    if (payload.location !== undefined) backendPayload.locationName = payload.location;
    if (payload.area !== undefined) backendPayload.totalArea = String(payload.area);
    if (payload.areaUnit !== undefined) backendPayload.areaUnit = payload.areaUnit.toLowerCase();
    if (payload.soilType !== undefined) backendPayload.soilType = payload.soilType;
    if (payload.description !== undefined) backendPayload.description = payload.description;
    if (payload.imageUrls !== undefined) backendPayload.imageUrls = payload.imageUrls;

    const raw = await bffRequest<ApiResponse<FarmRecord> | FarmRecord>(
        `/farmer/farms/${encodeURIComponent(farmId)}`,
        {
            method: 'PATCH',
            body: JSON.stringify(backendPayload),
        },
    );
    return normalizeFarmRecord(unwrap(raw));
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
    return normalizePublicFarm(unwrap(raw));
}

export async function getFarmPlots(
    farmId: string,
    signal?: AbortSignal,
): Promise<PlotRecord[]> {
    const raw = await bffRequest<
        | ApiResponse<PlotRecord[] | { plots?: PlotRecord[] }>
        | PlotRecord[]
        | { plots?: PlotRecord[] }
    >(`/farmer/farms/${encodeURIComponent(farmId)}/plots`, {
        method: 'GET',
        signal,
    });
    const data = unwrap(raw);
    const list = Array.isArray(data)
        ? data
        : data && typeof data === 'object' && Array.isArray(data.plots)
          ? data.plots
          : [];
    return list.map(normalizePlotRecord);
}

export async function createFarmPlot(
    farmId: string,
    payload: CreatePlotPayload,
): Promise<PlotRecord> {
    const backendPayload = {
        name: payload.code,
        area: String(payload.area),
        areaUnit: payload.areaUnit.toLowerCase(),
        imageUrls: payload.imageUrls,
    };
    const raw = await bffRequest<ApiResponse<PlotRecord> | PlotRecord>(
        `/farmer/farms/${encodeURIComponent(farmId)}/plots`,
        {
            method: 'POST',
            body: JSON.stringify(backendPayload),
        },
    );
    return normalizePlotRecord(unwrap(raw));
}

export async function getPlot(
    plotId: string,
    signal?: AbortSignal,
): Promise<PlotRecord> {
    const raw = await bffRequest<ApiResponse<PlotRecord> | PlotRecord>(
        `/farmer/plots/${encodeURIComponent(plotId)}`,
        { method: 'GET', signal },
    );
    return normalizePlotRecord(unwrap(raw));
}

export async function updatePlot(
    plotId: string,
    payload: UpdatePlotPayload,
): Promise<PlotRecord> {
    const backendPayload: Record<string, unknown> = {};
    if (payload.code !== undefined) backendPayload.name = payload.code;
    if (payload.area !== undefined) backendPayload.area = String(payload.area);
    if (payload.areaUnit !== undefined) backendPayload.areaUnit = payload.areaUnit.toLowerCase();
    if (payload.imageUrls !== undefined) backendPayload.imageUrls = payload.imageUrls;

    const raw = await bffRequest<ApiResponse<PlotRecord> | PlotRecord>(
        `/farmer/plots/${encodeURIComponent(plotId)}`,
        {
            method: 'PATCH',
            body: JSON.stringify(backendPayload),
        },
    );
    return normalizePlotRecord(unwrap(raw));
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

export async function deleteFarmerFarm(farmId: string): Promise<void> {
    await bffRequest(`/farmer/farms/${encodeURIComponent(farmId)}`, {
        method: 'DELETE',
    });
}

export async function deleteFarmerPlot(plotId: string): Promise<void> {
    await bffRequest(`/farmer/plots/${encodeURIComponent(plotId)}`, {
        method: 'DELETE',
    });
}

export async function getMediaUploadAuth(
    signal?: AbortSignal,
): Promise<Record<string, any>> {
    const raw = await bffRequest<ApiResponse<Record<string, any>> | Record<string, any>>(
        '/media/auth',
        { method: 'GET', signal },
    );
    return unwrap(raw);
}

export async function deleteMediaFile(fileId: string): Promise<void> {
    await bffRequest(`/media/${encodeURIComponent(fileId)}`, {
        method: 'DELETE',
    });
}
