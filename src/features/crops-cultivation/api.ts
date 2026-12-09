import { bffRequest } from '@/lib/api/bff-client';
import type { ApiResponse, Paginated } from '@/lib/api/contracts';
import type {
    ConfirmHarvestPayload,
    CreateCropCyclePayload,
    CreateProgressEventPayload,
    CropCycleRecord,
    CropTypeCatalogItem,
    CultivationEvent,
    HarvestRecord,
    UpdateCropCyclePayload,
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

export async function searchCropTypes(
    query?: string,
    signal?: AbortSignal,
): Promise<CropTypeCatalogItem[]> {
    const qs = query?.trim() ? `?q=${encodeURIComponent(query.trim())}` : '';
    const raw = await bffRequest<
        ApiResponse<CropTypeCatalogItem[]> | CropTypeCatalogItem[]
    >(`/crop-types${qs}`, {
        method: 'GET',
        signal,
    });
    const data = unwrap(raw);
    return Array.isArray(data) ? data : [];
}

export async function getMyCropCycles(
    filters?: { status?: string; stage?: string; plotId?: string },
    signal?: AbortSignal,
): Promise<CropCycleRecord[]> {
    const qs = new URLSearchParams();
    if (filters?.status && filters.status !== 'ALL') {
        qs.set('status', filters.status);
    }
    if (filters?.stage && filters.stage !== 'ALL') {
        qs.set('stage', filters.stage);
    }
    if (filters?.plotId) {
        qs.set('plotId', filters.plotId);
    }
    const query = qs.toString();

    const raw = await bffRequest<
        Paginated<CropCycleRecord> | ApiResponse<CropCycleRecord[]> | CropCycleRecord[]
    >(`/crop-cycles${query ? `?${query}` : ''}`, {
        method: 'GET',
        signal,
    });

    const data = unwrap(raw);
    return Array.isArray(data) ? data : [];
}

export async function createPlotCropCycle(
    plotId: string,
    payload: CreateCropCyclePayload,
): Promise<CropCycleRecord> {
    const raw = await bffRequest<ApiResponse<CropCycleRecord> | CropCycleRecord>(
        `/plots/${encodeURIComponent(plotId)}/crop-cycles`,
        {
            method: 'POST',
            body: JSON.stringify(payload),
        },
    );
    return unwrap(raw);
}

export async function getCropCycle(
    cycleId: string,
    signal?: AbortSignal,
): Promise<CropCycleRecord> {
    const raw = await bffRequest<ApiResponse<CropCycleRecord> | CropCycleRecord>(
        `/crop-cycles/${encodeURIComponent(cycleId)}`,
        {
            method: 'GET',
            signal,
        },
    );
    return unwrap(raw);
}

export async function updateCropCycle(
    cycleId: string,
    payload: UpdateCropCyclePayload,
): Promise<CropCycleRecord> {
    const raw = await bffRequest<ApiResponse<CropCycleRecord> | CropCycleRecord>(
        `/crop-cycles/${encodeURIComponent(cycleId)}`,
        {
            method: 'PATCH',
            body: JSON.stringify(payload),
        },
    );
    return unwrap(raw);
}

export async function getCropCycleProgress(
    cycleId: string,
    signal?: AbortSignal,
): Promise<CultivationEvent[]> {
    const raw = await bffRequest<
        ApiResponse<CultivationEvent[]> | CultivationEvent[]
    >(`/crop-cycles/${encodeURIComponent(cycleId)}/progress`, {
        method: 'GET',
        signal,
    });
    const data = unwrap(raw);
    return Array.isArray(data) ? data : [];
}

export async function addCropCycleProgress(
    cycleId: string,
    payload: CreateProgressEventPayload,
): Promise<CultivationEvent> {
    const raw = await bffRequest<
        ApiResponse<CultivationEvent> | CultivationEvent
    >(`/crop-cycles/${encodeURIComponent(cycleId)}/progress`, {
        method: 'POST',
        body: JSON.stringify(payload),
    });
    return unwrap(raw);
}

export async function confirmCropCycleHarvest(
    cycleId: string,
    payload: ConfirmHarvestPayload,
): Promise<HarvestRecord> {
    const raw = await bffRequest<ApiResponse<HarvestRecord> | HarvestRecord>(
        `/crop-cycles/${encodeURIComponent(cycleId)}/harvest`,
        {
            method: 'POST',
            body: JSON.stringify(payload),
        },
    );
    return unwrap(raw);
}

export async function createCropType(payload: {
    name: string;
    category: string;
    standardUnit?: string;
    defaultCycleDays?: number;
}): Promise<CropTypeCatalogItem> {
    const raw = await bffRequest<
        ApiResponse<CropTypeCatalogItem> | CropTypeCatalogItem
    >('/crop-types', {
        method: 'POST',
        body: JSON.stringify(payload),
    });
    return unwrap(raw);
}
