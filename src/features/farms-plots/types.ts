export type AreaUnit = 'M2' | 'DECIMAL' | 'ACRE' | 'HECTARE' | 'BIGHA';

export type VerificationStatus = 'NONE' | 'PENDING' | 'APPROVED' | 'REJECTED';

export type PlotStatus =
    | 'IDLE'
    | 'ACTIVE'
    | 'HARVEST_READY'
    | 'MAINTENANCE'
    | 'ARCHIVED';

export type MediaPurpose =
    | 'FARMER_AVATAR'
    | 'FARM_IMAGE'
    | 'VERIFICATION_EVIDENCE'
    | 'CROP_PROGRESS'
    | 'LISTING_IMAGE';

export interface MediaAsset {
    mediaId: string;
    url: string;
    purpose?: MediaPurpose | string;
    mimeType?: string;
    sizeBytes?: number;
}

export interface FarmerProfile {
    id: string;
    userId: string;
    name: string;
    profilePhotoId: string | null;
    profilePhotoUrl?: string | null;
    contact: string | null;
    description: string | null;
    experience: string | null;
    practices: string | null;
    location: string | null;
    verificationStatus: VerificationStatus;
    ratingAverage?: number | null;
    reviewsCount?: number;
    updatedAt?: string;
}

export interface UpdateFarmerProfilePayload {
    description?: string;
    experience?: string;
    practices?: string;
    location?: string;
    contact?: string;
    profilePhotoId?: string | null;
}

export interface FarmRecord {
    id: string;
    farmerId: string;
    name: string;
    location: string;
    areaM2: number;
    area?: string | number;
    areaUnit?: AreaUnit;
    soilType: string;
    description: string;
    availableCrops?: string[];
    images: MediaAsset[];
    imageUrls?: string[];
    verificationStatus: VerificationStatus;
    rejectionReason?: string | null;
    plotsCount?: number;
    allocatedPlotAreaM2?: number;
    remainingAreaM2?: number;
    createdAt?: string;
    updatedAt?: string;
}

export interface CreateFarmPayload {
    name: string;
    location: string;
    area: number;
    areaUnit: AreaUnit;
    soilType: string;
    description: string;
    imageUrls: string[];
}

export type UpdateFarmPayload = Partial<CreateFarmPayload>;

export interface PlotCropCycleSummary {
    id: string;
    cropName: string;
    variety?: string | null;
    stage: string;
    plantingDate: string;
    expectedHarvestDate: string;
}

export interface PlotRecord {
    id: string;
    farmId: string;
    code: string;
    areaM2: number;
    area?: string | number;
    areaUnit?: AreaUnit;
    status: PlotStatus;
    images: MediaAsset[];
    currentCycle?: PlotCropCycleSummary | null;
    createdAt?: string;
    updatedAt?: string;
}

export interface CreatePlotPayload {
    code: string;
    area: number;
    areaUnit: AreaUnit;
    imageUrls?: string[];
}

export interface UpdatePlotPayload {
    code?: string;
    area?: number;
    areaUnit?: AreaUnit;
    status?: PlotStatus;
    imageUrls?: string[];
}

export interface PublicPublishedCropSummary {
    id: string;
    listingId?: string;
    cropName: string;
    variety?: string | null;
    listingType?: string;
    unit?: string;
    priceMinor?: number;
    expectedHarvestDate?: string | null;
}

export interface PublicFarmProfile {
    id: string;
    farmerId: string;
    farmerName?: string;
    name: string;
    location: string;
    areaM2: number;
    soilType: string;
    description: string;
    images: MediaAsset[];
    verificationStatus: VerificationStatus;
    publishedCrops: PublicPublishedCropSummary[];
}

export interface PublicFarmerProfile {
    id: string;
    name: string;
    profilePhotoUrl?: string | null;
    location: string | null;
    description: string | null;
    experience: string | null;
    practices: string | null;
    verificationStatus: VerificationStatus;
    ratingAverage?: number | null;
    reviewsCount?: number;
    farms?: Array<{
        id: string;
        name: string;
        location: string;
        areaM2: number;
        soilType: string;
    }>;
}
