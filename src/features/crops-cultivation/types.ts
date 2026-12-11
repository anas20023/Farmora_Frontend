import type { AreaUnit, MediaAsset } from '@/features/farms-plots';

export type CultivationStage =
    | 'LAND_PREPARATION'
    | 'PLANTING'
    | 'GERMINATION'
    | 'GROWTH'
    | 'FLOWERING'
    | 'FRUIT_GRAIN_DEVELOPMENT'
    | 'HARVEST';

export type CropCycleStatus = 'ACTIVE' | 'HARVESTED' | 'ARCHIVED';

export type CropCategoryOption =
    | 'CEREAL'
    | 'PULSE'
    | 'VEGETABLE'
    | 'FRUIT'
    | 'OILSEED'
    | 'SPICE'
    | 'TUBER';

export type CultivationMethod =
    | 'ORGANIC'
    | 'CONVENTIONAL'
    | 'INTEGRATED_PEST_MANAGEMENT'
    | 'HYDROPONIC';

export interface CropTypeCatalogItem {
    id: string;
    name: string;
    category: CropCategoryOption | string;
    variety?: string | null;
    defaultUnit?: string;
}

export interface CultivationEvent {
    id: string;
    cycleId: string;
    stage: CultivationStage;
    notes: string;
    occurredAt: string;
    actorId?: string;
    actorName?: string;
    publicVisible: boolean;
    images: MediaAsset[];
}

export interface HarvestRecord {
    id: string;
    cycleId: string;
    actualQuantity: string;
    unit: string;
    harvestDate: string;
    shortageFlagged?: boolean;
    committedQuantity?: string;
    recordedAt?: string;
}

export interface CropCycleRecord {
    id: string;
    plotId: string;
    plotCode?: string;
    farmId?: string;
    farmName?: string;
    cropId?: string;
    cropName: string;
    category: string;
    variety?: string | null;
    plantingDate: string;
    expectedHarvestDate: string;
    areaM2: number;
    area?: string | number;
    areaUnit?: AreaUnit;
    method: CultivationMethod | string;
    seedInfo?: string | null;
    fertilizerInfo?: string | null;
    stage: CultivationStage;
    status: CropCycleStatus;
    reservedQuantity?: string;
    reservedUnit?: string;
    harvestRecord?: HarvestRecord | null;
    events?: CultivationEvent[];
    /** Images are ordered oldest to newest; the last URL is the current crop photo. */
    imageUrls?: string[];
    createdAt?: string;
    updatedAt?: string;
}

export interface CreateCropCyclePayload {
    cropTypeId?: string;
    cropName: string;
    category: CropCategoryOption | string;
    variety?: string;
    plantingDate: string;
    expectedHarvestDate: string;
    area: number;
    areaUnit: AreaUnit;
    method: CultivationMethod | string;
    seedInfo?: string;
    fertilizerInfo?: string;
    imageUrls?: string[];
}

export interface UpdateCropCyclePayload {
    expectedHarvestDate?: string;
    method?: CultivationMethod | string;
    seedInfo?: string;
    fertilizerInfo?: string;
    imageUrls?: string[];
}

export interface CreateProgressEventPayload {
    stage: CultivationStage;
    notes: string;
    occurredAt: string;
    imageIds: string[];
    imageUrls?: string[];
    publicVisible: boolean;
}

export interface ConfirmHarvestPayload {
    actualQuantity: string;
    unit: string;
    harvestDate: string;
}
