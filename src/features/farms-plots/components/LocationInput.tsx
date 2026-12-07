'use client';

import { MapPin } from 'lucide-react';

const REGIONAL_PRESETS = [
    'Sherpur, Bogura',
    'Birol, Dinajpur',
    'Bagha, Rajshahi',
    'Burichang, Cumilla',
    'Pirgachha, Rangpur',
    'Sharsha, Jashore',
    'Sonargaon, Narayanganj',
] as const;

interface LocationInputProps {
    id?: string;
    label?: string;
    value: string;
    onChange: (nextValue: string) => void;
    placeholder?: string;
    required?: boolean;
}

export function LocationInput({
    id = 'location-input',
    label = 'Location (Upazila / District)',
    value,
    onChange,
    placeholder = 'e.g. Sherpur Upazila, Bogura',
    required = true,
}: LocationInputProps) {
    return (
        <div className="space-y-2">
            <label
                htmlFor={id}
                className="block text-xs font-semibold text-muted"
            >
                {label} {required ? <span className="text-danger">*</span> : null}
            </label>
            <div className="relative flex items-center">
                <span className="pointer-events-none absolute left-3 text-muted">
                    <MapPin className="size-4 text-accent" aria-hidden="true" />
                </span>
                <input
                    id={id}
                    type="text"
                    required={required}
                    value={value}
                    onChange={(event) => onChange(event.target.value)}
                    placeholder={placeholder}
                    className="w-full rounded border border-border bg-background py-2.5 pl-9 pr-3 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                />
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-muted">Quick select:</span>
                {REGIONAL_PRESETS.map((preset) => (
                    <button
                        key={preset}
                        type="button"
                        onClick={() => onChange(preset)}
                        className="rounded border border-border bg-surface-secondary/60 px-2 py-0.5 text-[11px] text-muted hover:border-accent/50 hover:text-foreground transition-colors cursor-pointer"
                    >
                        {preset}
                    </button>
                ))}
            </div>
        </div>
    );
}
