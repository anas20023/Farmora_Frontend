import { toSquareMeters } from '@/features/farms-plots';
import type { AreaUnit } from '@/features/farms-plots';
import type {
    CropCategoryOption,
    CultivationMethod,
    CultivationStage,
} from './types';

export const CULTIVATION_STAGES: ReadonlyArray<{
    key: CultivationStage;
    label: string;
    description: string;
}> = [
    {
        key: 'LAND_PREPARATION',
        label: 'Land Preparation',
        description: 'Soil tillage, bed shaping, pH balancing, and basal compost.',
    },
    {
        key: 'PLANTING',
        label: 'Planting',
        description: 'Seed sowing or seedling transplanting at calibrated spacing.',
    },
    {
        key: 'GERMINATION',
        label: 'Germination',
        description: 'Sprouting emergence and early root establishment.',
    },
    {
        key: 'GROWTH',
        label: 'Growth',
        description: 'Vegetative canopy expansion, weeding, and nutrient feeding.',
    },
    {
        key: 'FLOWERING',
        label: 'Flowering',
        description: 'Bud formation, pollination, and moisture stabilization.',
    },
    {
        key: 'FRUIT_GRAIN_DEVELOPMENT',
        label: 'Fruit/Grain Development',
        description: 'Pod/grain filling, fruit sizing, and Brix/starch maturation.',
    },
    {
        key: 'HARVEST',
        label: 'Harvest',
        description: 'Crop cutting, field sorting, and post-harvest yield logging.',
    },
];

export const CROP_CATEGORY_OPTIONS: ReadonlyArray<{
    value: CropCategoryOption;
    label: string;
}> = [
    { value: 'CEREAL', label: 'Cereal & Grain' },
    { value: 'PULSE', label: 'Pulse & Legume' },
    { value: 'VEGETABLE', label: 'Vegetable' },
    { value: 'FRUIT', label: 'Fruit' },
    { value: 'OILSEED', label: 'Oilseed' },
    { value: 'SPICE', label: 'Spice & Herb' },
    { value: 'TUBER', label: 'Tuber & Root' },
];

export const CULTIVATION_METHOD_OPTIONS: ReadonlyArray<{
    value: CultivationMethod;
    label: string;
}> = [
    { value: 'ORGANIC', label: 'Certified Organic' },
    { value: 'INTEGRATED_PEST_MANAGEMENT', label: 'Integrated Pest Management (IPM)' },
    { value: 'CONVENTIONAL', label: 'Standard Conventional GAP' },
    { value: 'HYDROPONIC', label: 'Controlled Polyhouse / Hydroponic' },
];

export const HARVEST_UNIT_OPTIONS = [
    'kg',
    'quintal',
    'ton',
    'piece',
    'crate',
    'bag',
] as const;

export function getStageIndex(stage: CultivationStage): number {
    const idx = CULTIVATION_STAGES.findIndex((item) => item.key === stage);
    return idx === -1 ? 0 : idx;
}

export function getStageLabel(stage: CultivationStage): string {
    return (
        CULTIVATION_STAGES.find((item) => item.key === stage)?.label ?? stage
    );
}

export function getAllowedNextStages(
    currentStage: CultivationStage,
): ReadonlyArray<{ key: CultivationStage; label: string; description: string }> {
    const currentIndex = getStageIndex(currentStage);
    return CULTIVATION_STAGES.slice(currentIndex);
}

export function isValidStageTransition(
    currentStage: CultivationStage,
    nextStage: CultivationStage,
): boolean {
    return getStageIndex(nextStage) >= getStageIndex(currentStage);
}

export function validateCropCycleInput(input: {
    cropName: string;
    category: string;
    plantingDate: string;
    expectedHarvestDate: string;
    area: string;
    areaUnit: AreaUnit;
    plotAreaM2?: number;
}): string | null {
    if (!input.cropName.trim() || input.cropName.trim().length < 2) {
        return 'Crop name is required (at least 2 characters).';
    }
    if (!input.category.trim()) {
        return 'Crop category is required.';
    }
    if (!input.plantingDate) {
        return 'Planting date is required.';
    }
    if (!input.expectedHarvestDate) {
        return 'Estimated harvest date is required.';
    }
    if (input.expectedHarvestDate < input.plantingDate) {
        return 'Estimated harvest date must be on or after the planting date.';
    }
    const parsedArea = Number.parseFloat(input.area);
    if (!Number.isFinite(parsedArea) || parsedArea <= 0) {
        return 'Cultivation land area must be a positive number.';
    }
    if (typeof input.plotAreaM2 === 'number' && input.plotAreaM2 > 0) {
        const requestedM2 = toSquareMeters(parsedArea, input.areaUnit);
        if (requestedM2 > input.plotAreaM2 + 0.01) {
            return `Cultivation area (${Math.round(requestedM2).toLocaleString()} m²) exceeds plot capacity (${Math.round(input.plotAreaM2).toLocaleString()} m²).`;
        }
    }
    return null;
}

export function validateProgressEventInput(input: {
    currentStage: CultivationStage;
    nextStage: CultivationStage;
    notes: string;
    occurredAt: string;
}): string | null {
    if (!isValidStageTransition(input.currentStage, input.nextStage)) {
        return `Backward transition from ${getStageLabel(input.currentStage)} to ${getStageLabel(input.nextStage)} is not permitted.`;
    }
    if (!input.notes.trim() || input.notes.trim().length < 5) {
        return 'Please enter progress notes (at least 5 characters).';
    }
    if (!input.occurredAt) {
        return 'Event date is required.';
    }
    return null;
}

export function validateHarvestConfirmationInput(input: {
    actualQuantity: string;
    unit: string;
    harvestDate: string;
    plantingDate?: string;
}): string | null {
    const qty = Number.parseFloat(input.actualQuantity);
    if (!Number.isFinite(qty) || qty <= 0) {
        return 'Actual harvested quantity must be a positive number.';
    }
    if (!input.unit.trim()) {
        return 'Harvest quantity unit is required.';
    }
    if (!input.harvestDate) {
        return 'Actual harvest date is required.';
    }
    if (input.plantingDate && input.harvestDate < input.plantingDate) {
        return 'Harvest date cannot be earlier than the planting date.';
    }
    return null;
}
