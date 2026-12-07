import type { AreaUnit, PlotStatus } from './types';

export const AREA_UNIT_LABELS: Record<AreaUnit, string> = {
    M2: 'Square Meters (m²)',
    DECIMAL: 'Decimal (Shotok)',
    ACRE: 'Acres',
    HECTARE: 'Hectares',
    BIGHA: 'Bigha (Standard)',
};

const M2_PER_UNIT: Record<AreaUnit, number> = {
    M2: 1,
    DECIMAL: 40.4685642,
    ACRE: 4046.85642,
    HECTARE: 10000,
    BIGHA: 1337.8,
};

export const SOIL_TYPE_OPTIONS = [
    'Alluvial Silt Loam',
    'Sandy Clay Loam',
    'Red Barind Clay',
    'Brahmaputra Floodplain Loam',
    'Coastal Non-Saline Silt',
    'Organic Peat Loam',
    'Hill Terrace Red Loam',
    'Coco-peat Hydro Substrate',
] as const;

export const PLOT_STATUS_OPTIONS: ReadonlyArray<{
    value: PlotStatus;
    label: string;
}> = [
    { value: 'IDLE', label: 'Idle / Ready for Planting' },
    { value: 'ACTIVE', label: 'Active Cultivation' },
    { value: 'HARVEST_READY', label: 'Harvest Ready' },
    { value: 'MAINTENANCE', label: 'Soil Resting / Maintenance' },
    { value: 'ARCHIVED', label: 'Archived' },
];

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
]);

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export function toSquareMeters(area: number, unit: AreaUnit): number {
    if (!Number.isFinite(area) || area <= 0) return 0;
    return Math.round(area * M2_PER_UNIT[unit] * 100) / 100;
}

export function formatAreaM2(areaM2: number): string {
    if (!Number.isFinite(areaM2) || areaM2 <= 0) return '0 m²';
    const acres = areaM2 / M2_PER_UNIT.ACRE;
    const m2Text = `${Math.round(areaM2).toLocaleString('en-US')} m²`;
    if (acres >= 0.1) {
        return `${m2Text} (${acres.toFixed(2)} acres)`;
    }
    return m2Text;
}

export function validateMediaFile(file: File): string | null {
    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
        return 'Only JPEG, PNG, and WebP images are supported.';
    }
    if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) {
        return 'Image size must be 5 MB or smaller.';
    }
    return null;
}

export function validateFarmerProfileInput(input: {
    contact: string;
    location: string;
    description: string;
}): string | null {
    if (!input.location.trim()) {
        return 'Primary location or district is required.';
    }
    if (!input.description.trim() || input.description.trim().length < 15) {
        return 'Please provide a farm description of at least 15 characters.';
    }
    if (input.contact.trim()) {
        const digits = input.contact.trim().replace(/[\s\-()+]/g, '');
        if (digits.length < 8 || digits.length > 16 || !/^\d+$/.test(digits)) {
            return 'Enter a valid contact phone number (8 to 16 digits).';
        }
    }
    return null;
}

export function validateFarmInput(input: {
    name: string;
    location: string;
    area: string;
    areaUnit: AreaUnit;
    soilType: string;
    description: string;
}): string | null {
    if (!input.name.trim() || input.name.trim().length < 3) {
        return 'Farm name must be at least 3 characters.';
    }
    if (!input.location.trim()) {
        return 'Farm location is required.';
    }
    const parsedArea = Number.parseFloat(input.area);
    if (!Number.isFinite(parsedArea) || parsedArea <= 0) {
        return 'Farm area must be a positive number.';
    }
    if (!input.soilType.trim()) {
        return 'Please select or enter a soil type.';
    }
    if (!input.description.trim() || input.description.trim().length < 15) {
        return 'Farm description must be at least 15 characters.';
    }
    return null;
}

export function validatePlotInput(input: {
    code: string;
    area: string;
    areaUnit: AreaUnit;
    maxAvailableM2?: number;
}): string | null {
    if (!input.code.trim()) {
        return 'Plot identifier (e.g. Plot A-1) is required.';
    }
    if (!/^[A-Za-z0-9_-]{1,32}$/.test(input.code.trim())) {
        return 'Plot ID may contain letters, numbers, hyphens, and underscores (max 32 characters).';
    }
    const parsedArea = Number.parseFloat(input.area);
    if (!Number.isFinite(parsedArea) || parsedArea <= 0) {
        return 'Plot area must be a positive number.';
    }
    if (typeof input.maxAvailableM2 === 'number') {
        const requestedM2 = toSquareMeters(parsedArea, input.areaUnit);
        if (requestedM2 > input.maxAvailableM2 + 0.01) {
            return `Requested plot area (${Math.round(requestedM2).toLocaleString()} m²) exceeds remaining unallocated farm area (${Math.round(input.maxAvailableM2).toLocaleString()} m²).`;
        }
    }
    return null;
}
