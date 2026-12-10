/**
 * Types for the weather-grounded farmer advisory.
 *
 * These mirror `Farmora_Backend/src/services/advisory.service.ts` exactly.
 */

export type AdvisorySeverity = 'INFO' | 'CAUTION' | 'WARNING';

export interface AdvisoryAction {
    id: string;
    severity: AdvisorySeverity;
    title: string;
    detail: string;
    relatedDate?: string;
}

export interface AdvisoryCropCycle {
    id: string;
    cropName: string;
    variety: string | null;
    category: string | null;
    plotName: string;
    farmName: string;
    stage: string;
    status: string;
    plantingDate: string | null;
    expectedHarvestDate: string | null;
    daysToExpectedHarvest: number | null;
}

export interface AdvisoryFarm {
    id: string;
    name: string;
    locationName: string | null;
    latitude: number;
    longitude: number;
    soilType: string | null;
    areaUnit: string | null;
    totalArea: string | null;
}

export interface AdvisoryForecastDay {
    date: string;
    weatherCode: number;
    temperatureMaxC: number;
    temperatureMinC: number;
    precipitationMm: number;
    precipitationProbabilityMax: number;
    windSpeedMaxKmh: number;
    humidityMean: number;
    uvIndexMax: number;
}

export interface FarmerAdvisory {
    farm: AdvisoryFarm;
    locationSource: 'FARM_COORDINATES' | 'BROWSER_GEOLOCATION';
    forecast: {
        timezone: string;
        generatedAt: string;
        days: AdvisoryForecastDay[];
    };
    cropCycles: AdvisoryCropCycle[];
    doActions: AdvisoryAction[];
    dontActions: AdvisoryAction[];
    summary: string;
    disclaimer: string;
}

/** Human-readable label for a WMO weather code. */
export function describeWeatherCode(code: number): string {
    if (code === 0) return 'Clear sky';
    if (code <= 2) return 'Partly cloudy';
    if (code === 3) return 'Overcast';
    if (code <= 48) return 'Fog';
    if (code <= 55) return 'Drizzle';
    if (code <= 57) return 'Freezing drizzle';
    if (code <= 65) return 'Rain';
    if (code <= 67) return 'Freezing rain';
    if (code <= 77) return 'Snow';
    if (code <= 82) return 'Rain showers';
    if (code <= 86) return 'Snow showers';
    if (code <= 99) return 'Thunderstorm';
    return 'Unknown';
}

/** Turns a crop-stage enum value into a readable label. */
export function formatCropStage(stage: string): string {
    return stage
        .toLowerCase()
        .split('_')
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
}

/**
 * Turns a failed advisory request into an actionable message.
 *
 * A 404 on this route almost always means the backend process was started
 * before the advisory route was registered and has not been restarted since.
 * Saying so is far more useful than echoing "Route not found".
 */
export function describeAdvisoryError(error: unknown): string {
    const status =
        typeof error === 'object' && error !== null && 'status' in error
            ? Number((error as { status: unknown }).status)
            : undefined;

    if (status === 404) {
        return 'The advisory service is not available on the running backend. Restart the Farmora backend so it picks up the /ai/advisory route, then retry.';
    }

    if (status === 401) {
        return 'Your session has expired. Sign in again to load the advisory.';
    }

    if (status === 403) {
        return 'The advisory is available to farmer and admin accounts only.';
    }

    if (status === 503) {
        return 'The weather provider is temporarily unavailable. The advisory will work again once it responds.';
    }

    if (error instanceof Error && error.message) {
        return error.message;
    }

    return 'Could not load the advisory right now.';
}
