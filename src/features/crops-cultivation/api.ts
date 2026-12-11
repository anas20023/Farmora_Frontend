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
    const qs = query?.trim()
        ? `?search=${encodeURIComponent(query.trim())}&limit=50`
        : '?limit=50';
    const raw = await bffRequest<
        ApiResponse<CropTypeCatalogItem[]> | CropTypeCatalogItem[]
    >(`/crop-types${qs}`, {
        method: 'GET',
        signal,
    });
    const data = unwrap(raw);
    return Array.isArray(data) ? data : [];
}

function mapFrontendStageFromBackend(stage: unknown): CropCycleRecord['stage'] {
    const s = String(stage ?? 'LAND_PREPARATION').toUpperCase();
    if (s === 'VEGETATIVE') return 'GROWTH';
    if (s === 'FRUITING') return 'FRUIT_GRAIN_DEVELOPMENT';
    if (s === 'HARVEST_READY' || s === 'HARVESTED') return 'HARVEST';
    return s as CropCycleRecord['stage'];
}

function normalizeCultivationEvent(rawInput: unknown): CultivationEvent {
    const ev = (rawInput && typeof rawInput === 'object' ? rawInput : {}) as Record<string, any>;
    const description = String(ev.notes ?? ev.description ?? '');
    const storedImageLine = description.match(/(?:^|\n)Images:\s*([\s\S]+)$/)?.[1];
    const imageUrls: string[] = Array.isArray(ev.imageUrls)
        ? ev.imageUrls.map(String)
        : storedImageLine
          ? storedImageLine.split(',').map((url) => url.trim()).filter(Boolean)
          : [];
    const notes = description.replace(/\nImages:\s*[\s\S]+$/, '').trim();
    const rawImages: any[] = Array.isArray(ev.images)
        ? ev.images
        : imageUrls.map((url, idx) => ({
              mediaId: `${ev.id ?? 'img'}-${idx}`,
              url,
              purpose: 'CROP_PROGRESS',
          }));

    return {
        id: String(ev.id ?? ''),
        cycleId: String(ev.cycleId ?? ev.cropCycleId ?? ''),
        stage: mapFrontendStageFromBackend(ev.stage ?? ev.activityType),
        notes,
        occurredAt: String(ev.occurredAt ?? ev.activityDate ?? ev.createdAt ?? '').slice(0, 10),
        actorId: ev.actorId,
        actorName: ev.actorName,
        publicVisible: Boolean(ev.publicVisible ?? true),
        images: rawImages,
    };
}

function normalizeCropCycleRecord(rawInput: unknown): CropCycleRecord {
    const c = (rawInput && typeof rawInput === 'object' ? rawInput : {}) as Record<string, any>;
    const cropType = (c.cropType ?? {}) as Record<string, any>;
    const plot = (c.plot ?? {}) as Record<string, any>;
    const farm = (plot.farm ?? {}) as Record<string, any>;
    const rawEvents: any[] = Array.isArray(c.events)
        ? c.events
        : Array.isArray(c.cultivationActivities)
          ? c.cultivationActivities
          : [];
    const events = rawEvents.map(normalizeCultivationEvent);
    const statusRaw = String(c.status ?? 'ACTIVE').toUpperCase();
    const status: CropCycleRecord['status'] =
        statusRaw === 'COMPLETED'
            ? 'HARVESTED'
            : statusRaw === 'CANCELLED'
              ? 'ARCHIVED'
              : (statusRaw as CropCycleRecord['status']);

    return {
        id: String(c.id ?? ''),
        plotId: String(c.plotId ?? plot.id ?? ''),
        plotCode: c.plotCode ?? plot.name ?? undefined,
        farmId: c.farmId ?? farm.id ?? undefined,
        farmName: c.farmName ?? farm.name ?? undefined,
        cropId: c.cropId ?? c.cropTypeId ?? cropType.id ?? undefined,
        cropName: String(c.cropName ?? cropType.name ?? c.name ?? 'Crop'),
        category: String(c.category ?? cropType.category ?? 'VEGETABLE'),
        variety: c.variety ?? cropType.variety ?? null,
        plantingDate: String(c.plantingDate ?? '').slice(0, 10),
        expectedHarvestDate: String(c.expectedHarvestDate ?? '').slice(0, 10),
        areaM2: Number(c.areaM2 ?? plot.areaSqm ?? 0) || 0,
        area: c.area ?? plot.area ?? undefined,
        areaUnit: c.areaUnit ?? undefined,
        method: String(c.method ?? 'ORGANIC'),
        seedInfo: c.seedInfo ?? null,
        fertilizerInfo: c.fertilizerInfo ?? c.notes ?? null,
        stage: mapFrontendStageFromBackend(c.stage ?? c.currentStage),
        status,
        reservedQuantity: c.reservedQuantity,
        reservedUnit: c.reservedUnit,
        harvestRecord: c.harvestRecord ?? null,
        events,
        imageUrls: events.flatMap((event) =>
            event.images.map((image) => image.url).filter(Boolean),
        ),
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
    };
}

export async function getMyCropCycles(
    filters?: { status?: string; stage?: string; plotId?: string },
    signal?: AbortSignal,
): Promise<CropCycleRecord[]> {
    const qs = new URLSearchParams();
    if (filters?.status && filters.status !== 'ALL') {
        const mappedStatus =
            filters.status === 'HARVESTED'
                ? 'COMPLETED'
                : filters.status === 'ARCHIVED'
                  ? 'CANCELLED'
                  : filters.status;
        qs.set('status', mappedStatus);
    }
    if (filters?.stage && filters.stage !== 'ALL') {
        qs.set('stage', mapBackendStage(filters.stage));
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
    return Array.isArray(data) ? data.map(normalizeCropCycleRecord) : [];
}

export async function createPlotCropCycle(
    plotId: string,
    payload: CreateCropCyclePayload,
): Promise<CropCycleRecord> {
    const notesParts = [
        payload.method ? `Method: ${payload.method}` : null,
        payload.seedInfo ? `Seed: ${payload.seedInfo}` : null,
        payload.fertilizerInfo ? `Inputs: ${payload.fertilizerInfo}` : null,
        payload.area ? `Area: ${payload.area} ${payload.areaUnit}` : null,
    ].filter(Boolean);

    const backendPayload = {
        cropTypeId: payload.cropTypeId,
        name: payload.variety
            ? `${payload.cropName} (${payload.variety})`
            : payload.cropName,
        plantingDate: payload.plantingDate || undefined,
        expectedHarvestDate: payload.expectedHarvestDate || undefined,
        ...(notesParts.length > 0 ? { notes: notesParts.join(' · ') } : {}),
        ...(payload.imageUrls?.length ? { imageUrls: payload.imageUrls } : {}),
    };

    const raw = await bffRequest<ApiResponse<CropCycleRecord> | CropCycleRecord>(
        `/plots/${encodeURIComponent(plotId)}/crop-cycles`,
        {
            method: 'POST',
            body: JSON.stringify(backendPayload),
        },
    );
    return normalizeCropCycleRecord(unwrap(raw));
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
    return normalizeCropCycleRecord(unwrap(raw));
}

export async function updateCropCycle(
    cycleId: string,
    payload: UpdateCropCyclePayload,
): Promise<CropCycleRecord> {
    const notesParts = [
        payload.method ? `Method: ${payload.method}` : null,
        payload.seedInfo ? `Seed: ${payload.seedInfo}` : null,
        payload.fertilizerInfo ? `Inputs: ${payload.fertilizerInfo}` : null,
    ].filter(Boolean);

    const backendPayload: Record<string, unknown> = {
        ...(payload.expectedHarvestDate
            ? { expectedHarvestDate: payload.expectedHarvestDate }
            : {}),
        ...(notesParts.length > 0 ? { notes: notesParts.join(' · ') } : {}),
        ...(payload.imageUrls?.length ? { imageUrls: payload.imageUrls } : {}),
    };

    const raw = await bffRequest<ApiResponse<CropCycleRecord> | CropCycleRecord>(
        `/crop-cycles/${encodeURIComponent(cycleId)}`,
        {
            method: 'PATCH',
            body: JSON.stringify(backendPayload),
        },
    );
    return normalizeCropCycleRecord(unwrap(raw));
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
    return Array.isArray(data) ? data.map(normalizeCultivationEvent) : [];
}

function mapBackendStage(stage: string): string {
    const s = stage.toUpperCase();
    if (s === 'GROWTH') return 'VEGETATIVE';
    if (s === 'FRUIT_GRAIN_DEVELOPMENT') return 'FRUITING';
    if (s === 'HARVEST') return 'HARVEST_READY';
    return s;
}

export async function addCropCycleProgress(
    cycleId: string,
    payload: CreateProgressEventPayload,
): Promise<CultivationEvent> {
    const backendPayload = {
        stage: mapBackendStage(payload.stage),
        ...(payload.occurredAt ? { activityDate: payload.occurredAt } : {}),
        ...(payload.notes?.trim() ? { description: payload.notes.trim() } : {}),
        ...(Array.isArray(payload.imageUrls) && payload.imageUrls.length > 0
            ? { imageUrls: payload.imageUrls }
            : {}),
    };

    const raw = await bffRequest<
        ApiResponse<CultivationEvent> | CultivationEvent
    >(`/crop-cycles/${encodeURIComponent(cycleId)}/progress`, {
        method: 'POST',
        body: JSON.stringify(backendPayload),
    });
    return normalizeCultivationEvent(unwrap(raw));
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
