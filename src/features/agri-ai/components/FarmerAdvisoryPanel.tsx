'use client';

import { useCallback, useEffect, useState } from 'react';
import {
    AlertTriangle,
    CheckCircle2,
    CloudRain,
    Compass,
    Droplets,
    Loader2,
    MapPin,
    RefreshCw,
    ShieldAlert,
    Sun,
    Thermometer,
    Wind,
    XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getFarmerAdvisory } from '@/features/agri-ai/api';
import {
    describeAdvisoryError,
    describeWeatherCode,
    formatCropStage,
    type AdvisoryAction,
    type AdvisoryForecastDay,
    type FarmerAdvisory,
} from '@/features/agri-ai/types/advisory';
import { LoadingSkeleton } from '@/components/common/feedback';

interface FarmerAdvisoryPanelProps {
    /** Renders compactly when embedded in a side column. */
    compact?: boolean;
}

/**
 * Weather-grounded advisory panel for farmers.
 *
 * Reads the farmer's browser location (with explicit permission), fetches the
 * upcoming forecast for that position together with the farm's active crop
 * cycles, and renders the derived "do" and "don't" actions.
 *
 * The browser location is used for the forecast lookup only; it is never
 * persisted to the farm record.
 */
export function FarmerAdvisoryPanel({ compact = false }: FarmerAdvisoryPanelProps) {
    const [advisory, setAdvisory] = useState<FarmerAdvisory | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [locating, setLocating] = useState(false);
    const [locationState, setLocationState] = useState<
        'idle' | 'requesting' | 'granted' | 'denied' | 'unavailable'
    >('idle');
    const [coordinates, setCoordinates] = useState<{
        latitude: number;
        longitude: number;
    } | null>(null);

    // The fetch itself only sets state after an `await`, so the effect body
    // below never performs a synchronous setState.
    const fetchAdvisory = useCallback(
        async (
            signal: AbortSignal | undefined,
            coords?: { latitude: number; longitude: number } | null,
        ) => {
            const data = await getFarmerAdvisory(
                coords ? { coordinates: coords } : undefined,
                signal,
            );
            setAdvisory(data);
        },
        [],
    );

    useEffect(() => {
        const controller = new AbortController();

        const run = async () => {
            try {
                await fetchAdvisory(controller.signal, null);
            } catch (err: unknown) {
                if ((err as { name?: string })?.name === 'AbortError') return;
                setError(describeAdvisoryError(err));
            } finally {
                setLoading(false);
            }
        };

        void run();
        return () => controller.abort();
    }, [fetchAdvisory]);

    /** User-initiated reload: resets the flags synchronously, then fetches. */
    const loadAdvisory = async (
        coords?: { latitude: number; longitude: number } | null,
    ) => {
        setLoading(true);
        setError(null);
        try {
            await fetchAdvisory(undefined, coords);
        } catch (err: unknown) {
            setError(describeAdvisoryError(err));
        } finally {
            setLoading(false);
        }
    };

    /**
     * Requests the browser location and reloads the advisory against it.
     *
     * A refusal is not an error — the panel keeps working with the farm's
     * saved coordinates.
     */
    const requestBrowserLocation = () => {
        if (typeof navigator === 'undefined' || !navigator.geolocation) {
            setLocationState('unavailable');
            toast.error('This browser does not support location sharing.');
            return;
        }

        setLocationState('requesting');
        setLocating(true);

        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const coords = {
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude,
                };
                setCoordinates(coords);
                setLocationState('granted');
                setLocating(false);
                toast.success('Using your current location for the forecast.');
                await loadAdvisory(coords);
            },
            (geoError) => {
                setLocating(false);
                setLocationState(
                    geoError.code === geoError.PERMISSION_DENIED
                        ? 'denied'
                        : 'unavailable',
                );
                toast(
                    geoError.code === geoError.PERMISSION_DENIED
                        ? 'Location sharing was declined. We’ll use the saved farm coordinates.'
                        : 'We couldn’t get a reliable location. We’ll use the saved farm coordinates.',
                );
                void loadAdvisory(null);
            },
            { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
        );
    };

    const severityMeta: Record<
        AdvisoryAction['severity'],
        { className: string; icon: typeof CheckCircle2 }
    > = {
        INFO: {
            className: 'border-border bg-surface-secondary/40 text-foreground',
            icon: CheckCircle2,
        },
        CAUTION: {
            className: 'border-warning/30 bg-warning/5 text-foreground',
            icon: AlertTriangle,
        },
        WARNING: {
            className: 'border-danger/30 bg-danger/5 text-foreground',
            icon: ShieldAlert,
        },
    };

    const renderAction = (action: AdvisoryAction) => {
        const meta = severityMeta[action.severity];
        const Icon = meta.icon;

        return (
            <li
                key={action.id}
                className={`flex items-start gap-2.5 rounded border p-3 ${meta.className}`}
            >
                <Icon
                    className={`mt-0.5 size-4 shrink-0 ${
                        action.severity === 'WARNING'
                            ? 'text-danger'
                            : action.severity === 'CAUTION'
                              ? 'text-warning'
                              : 'text-accent'
                    }`}
                />
                <div className="min-w-0">
                    <p className="text-xs font-semibold">{action.title}</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
                        {action.detail}
                    </p>
                    {action.relatedDate ? (
                        <p className="mt-1 text-[10px] font-medium text-muted/80">
                            Relevant day: {action.relatedDate}
                        </p>
                    ) : null}
                </div>
            </li>
        );
    };

    const renderForecastDay = (day: AdvisoryForecastDay) => (
        <div
            key={day.date}
            className="rounded border border-border bg-surface-secondary/40 p-2.5 text-center"
        >
            <p className="text-[10px] font-semibold text-muted">
                {new Date(`${day.date}T00:00:00`).toLocaleDateString('en-BD', {
                    weekday: 'short',
                    day: 'numeric',
                })}
            </p>
            <p className="mt-1 text-[10px] font-medium text-foreground">
                {describeWeatherCode(day.weatherCode)}
            </p>
            <p className="mt-1 text-[10px] text-muted">
                {day.temperatureMaxC}° / {day.temperatureMinC}°
            </p>
            {day.precipitationMm > 0 ? (
                <p className="mt-0.5 text-[10px] font-semibold text-accent">
                    {day.precipitationMm} mm
                </p>
            ) : null}
        </div>
    );

    if (loading && !advisory) {
        return (
            <div className="rounded border border-border bg-surface p-5">
                <LoadingSkeleton
                    variant="charts"
                    label="Loading weather advisory"
                />
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {/* Header */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent">
                        <Compass className="size-3.5" />
                        <span>WEATHER-GROUNDED ADVISORY</span>
                    </div>
                    <h2 className="mt-1 font-display text-lg font-bold text-foreground">
                        What to do and avoid
                    </h2>
                    <p className="text-[11px] text-muted">
                        {advisory
                            ? `Forecast for ${advisory.farm.locationName ?? advisory.farm.name} · next ${advisory.forecast.days.length} days`
                            : 'Loading forecast and crop cycles...'}
                    </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                    <button
                        type="button"
                        onClick={requestBrowserLocation}
                        disabled={locating}
                        className="inline-flex items-center gap-1.5 rounded border border-border px-3 py-1.5 text-xs font-semibold text-muted hover:bg-surface-secondary hover:text-foreground disabled:opacity-50 cursor-pointer"
                    >
                        {locating ? (
                            <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                            <MapPin className="size-3.5" />
                        )}
                        <span>Use my location</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => void loadAdvisory(coordinates)}
                        disabled={loading}
                        aria-label="Refresh advisory"
                        className="rounded border border-border p-1.5 text-muted hover:bg-surface-secondary hover:text-foreground disabled:opacity-50 cursor-pointer"
                    >
                        {loading ? (
                            <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                            <RefreshCw className="size-3.5" />
                        )}
                    </button>
                </div>
            </div>

            {/* Location source */}
            {advisory ? (
                <div className="flex flex-wrap items-center gap-2 text-[10px] text-muted">
                    <span className="inline-flex items-center gap-1 rounded bg-surface-secondary px-2 py-1">
                        <MapPin className="size-3" />
                        {advisory.locationSource === 'BROWSER_GEOLOCATION'
                            ? 'Forecast uses your current browser location'
                            : 'Forecast uses the farm’s saved coordinates'}
                    </span>
                    <span className="rounded bg-surface-secondary px-2 py-1">
                        {advisory.farm.latitude.toFixed(4)},{' '}
                        {advisory.farm.longitude.toFixed(4)}
                    </span>
                    {locationState === 'denied' ? (
                        <span className="rounded bg-warning/10 px-2 py-1 text-warning">
                            Location permission denied — using saved coordinates
                        </span>
                    ) : null}
                    {locationState === 'unavailable' ? (
                        <span className="rounded bg-warning/10 px-2 py-1 text-warning">
                            Location unavailable — using saved coordinates
                        </span>
                    ) : null}
                </div>
            ) : null}

            {error ? (
                <div
                    role="alert"
                    className="rounded border border-danger/30 bg-danger/10 p-3 text-xs text-danger"
                >
                    {error}
                </div>
            ) : null}

            {advisory ? (
                <>
                    {/* Summary */}
                    <p className="rounded border border-border bg-surface p-3 text-xs leading-relaxed text-foreground">
                        {advisory.summary}
                    </p>

                    {/* Forecast strip */}
                    {!compact ? (
                        <div className="rounded border border-border bg-surface p-4">
                            <div className="mb-3 flex items-center gap-1.5 text-xs font-bold text-foreground">
                                <CloudRain className="size-4 text-accent" />
                                <span>Upcoming forecast</span>
                            </div>
                            <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                                {advisory.forecast.days.map(renderForecastDay)}
                            </div>
                            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-muted">
                                <span className="inline-flex items-center gap-1">
                                    <Droplets className="size-3" />
                                    Humidity{' '}
                                    {advisory.forecast.days[0]?.humidityMean ?? '—'}%
                                </span>
                                <span className="inline-flex items-center gap-1">
                                    <Wind className="size-3" />
                                    Max wind{' '}
                                    {Math.max(
                                        ...advisory.forecast.days.map(
                                            (d) => d.windSpeedMaxKmh,
                                        ),
                                    )}{' '}
                                    km/h
                                </span>
                                <span className="inline-flex items-center gap-1">
                                    <Thermometer className="size-3" />
                                    Max temp{' '}
                                    {Math.max(
                                        ...advisory.forecast.days.map(
                                            (d) => d.temperatureMaxC,
                                        ),
                                    )}
                                    °C
                                </span>
                                <span className="inline-flex items-center gap-1">
                                    <Sun className="size-3" />
                                    Max UV{' '}
                                    {Math.max(
                                        ...advisory.forecast.days.map(
                                            (d) => d.uvIndexMax,
                                        ),
                                    )}
                                </span>
                            </div>
                        </div>
                    ) : null}

                    {/* Active crop cycles */}
                    {advisory.cropCycles.length > 0 ? (
                        <div className="rounded border border-border bg-surface p-4">
                            <div className="mb-2.5 flex items-center gap-1.5 text-xs font-bold text-foreground">
                                <Sun className="size-4 text-accent" />
                                <span>Your active crop cycles</span>
                            </div>
                            <ul className="space-y-1.5">
                                {advisory.cropCycles.map((cycle) => (
                                    <li
                                        key={cycle.id}
                                        className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px]"
                                    >
                                        <span className="font-semibold text-foreground">
                                            {cycle.cropName}
                                        </span>
                                        {cycle.variety ? (
                                            <span className="text-muted">
                                                {cycle.variety}
                                            </span>
                                        ) : null}
                                        <span className="rounded bg-accent/10 px-1.5 py-0.5 text-[10px] font-semibold text-accent">
                                            {formatCropStage(cycle.stage)}
                                        </span>
                                        <span className="text-muted">
                                            {cycle.plotName}
                                        </span>
                                        {cycle.daysToExpectedHarvest !== null ? (
                                            <span className="text-muted">
                                                {cycle.daysToExpectedHarvest >= 0
                                                    ? `harvest in ${cycle.daysToExpectedHarvest}d`
                                                    : `harvest was ${Math.abs(cycle.daysToExpectedHarvest)}d ago`}
                                            </span>
                                        ) : null}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ) : null}

                    {/* Do / Don't */}
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                        <div className="rounded border border-success/30 bg-success/5 p-4">
                            <div className="mb-2.5 flex items-center gap-1.5 text-xs font-bold text-foreground">
                                <CheckCircle2 className="size-4 text-success" />
                                <span>Do</span>
                            </div>
                            <ul className="space-y-2">
                                {advisory.doActions.map(renderAction)}
                            </ul>
                        </div>

                        <div className="rounded border border-danger/30 bg-danger/5 p-4">
                            <div className="mb-2.5 flex items-center gap-1.5 text-xs font-bold text-foreground">
                                <XCircle className="size-4 text-danger" />
                                <span>Don’t</span>
                            </div>
                            <ul className="space-y-2">
                                {advisory.dontActions.map(renderAction)}
                            </ul>
                        </div>
                    </div>

                    <p className="text-[10px] leading-relaxed text-muted/80">
                        {advisory.disclaimer}
                    </p>
                </>
            ) : null}
        </div>
    );
}
