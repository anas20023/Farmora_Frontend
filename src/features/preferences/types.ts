export interface UserPreferences {
    preferredCategories: string[];
    preferredDivisions: string[];
    maxPriceMinor: number | null;
    searchHistoryOptIn: boolean;
}

export interface UpdateUserPreferencesPayload {
    preferredCategories?: string[];
    preferredDivisions?: string[];
    maxPriceMinor?: number | null;
    searchHistoryOptIn?: boolean;
    clearSearchHistory?: boolean;
}
