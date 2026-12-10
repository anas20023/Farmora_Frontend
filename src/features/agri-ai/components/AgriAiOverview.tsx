import { FarmerAdvisoryPanel } from './FarmerAdvisoryPanel';

/** The farmer page is for weather and crop guidance; chat lives in the global FAB. */
export function AgriAiOverview() {
    return (
        <div className="space-y-6">
            <div>
                <p className="text-xs font-semibold tracking-wide text-accent">WEATHER + CROP GUIDANCE</p>
                <h1 className="mt-1 font-display text-2xl font-bold text-foreground">Your farm advisory</h1>
                <p className="mt-1 max-w-2xl text-sm text-muted">
                    Share your current location when you are ready. Farmora will compare the local forecast with your active crop cycles and explain the next sensible steps.
                </p>
            </div>

            <FarmerAdvisoryPanel />
        </div>
    );
}
