'use client';

import { useEffect, useState } from 'react';
import { Card, Button } from '@heroui/react';
import { Loader2, SlidersHorizontal, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import {
    getMyPreferences,
    updateMyPreferences,
    type UserPreferences,
} from '@/features/preferences';

const CROP_CATEGORIES = [
    'CEREAL',
    'PULSE',
    'OILSEED',
    'TUBER',
    'FIBER',
    'SUGAR_CROP',
    'VEGETABLE',
    'LEAFY_VEGETABLE',
    'FRUIT',
    'SPICE',
    'BEVERAGE',
    'INDUSTRIAL',
    'COMMERCIAL',
    'OTHER',
];

const DIVISIONS = [
    'Dhaka',
    'Rajshahi',
    'Rangpur',
    'Chattogram',
    'Sylhet',
    'Khulna',
    'Barishal',
    'Mymensingh',
];

export function PreferencesCard() {
    const [prefs, setPrefs] = useState<UserPreferences>({
        preferredCategories: [],
        preferredDivisions: [],
        maxPriceMinor: null,
        searchHistoryOptIn: true,
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        const controller = new AbortController();
        getMyPreferences(controller.signal)
            .then((data) => setPrefs(data))
            .catch(() => {})
            .finally(() => setLoading(false));
        return () => controller.abort();
    }, []);

    const toggleCategory = (cat: string) => {
        setPrefs((prev) => ({
            ...prev,
            preferredCategories: prev.preferredCategories.includes(cat)
                ? prev.preferredCategories.filter((c) => c !== cat)
                : [...prev.preferredCategories, cat],
        }));
    };

    const toggleDivision = (div: string) => {
        setPrefs((prev) => ({
            ...prev,
            preferredDivisions: prev.preferredDivisions.includes(div)
                ? prev.preferredDivisions.filter((d) => d !== div)
                : [...prev.preferredDivisions, div],
        }));
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            const updated = await updateMyPreferences(prefs);
            setPrefs(updated);
            toast.success('Preferences saved');
        } catch (err: any) {
            toast.error(err?.message || 'Failed to save preferences');
        } finally {
            setSaving(false);
        }
    };

    const handleClearHistory = async () => {
        setSaving(true);
        try {
            await updateMyPreferences({ clearSearchHistory: true });
            toast.success('Search history cleared');
        } catch (err: any) {
            toast.error(err?.message || 'Failed to clear search history');
        } finally {
            setSaving(false);
        }
    };

    return (
        <Card variant="default" className="md:col-span-2 border border-border bg-surface">
            <Card.Header className="px-6 pt-6 pb-2">
                <Card.Title className="text-lg font-semibold text-foreground flex items-center gap-2">
                    <SlidersHorizontal className="size-5 text-accent" />
                    Marketplace &amp; Recommendation Preferences
                </Card.Title>
                <Card.Description className="text-sm text-muted">
                    Customize your preferred crop categories, divisions, and recommendation settings
                </Card.Description>
            </Card.Header>
            <Card.Content className="px-6 py-4 space-y-5">
                {loading ? (
                    <div className="flex items-center gap-2 text-xs text-muted py-4">
                        <Loader2 className="size-4 animate-spin" />
                        <span>Loading preferences...</span>
                    </div>
                ) : (
                    <>
                        <div>
                            <label className="text-xs font-semibold text-muted block mb-2">
                                Preferred Crop Categories
                            </label>
                            <div className="flex flex-wrap gap-2">
                                {CROP_CATEGORIES.map((cat) => {
                                    const active = prefs.preferredCategories.includes(cat);
                                    return (
                                        <button
                                            key={cat}
                                            type="button"
                                            onClick={() => toggleCategory(cat)}
                                            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                                                active
                                                    ? 'border-accent bg-accent/15 text-accent font-semibold'
                                                    : 'border-border bg-surface-secondary/40 text-muted hover:text-foreground'
                                            }`}
                                        >
                                            {cat}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div>
                            <label className="text-xs font-semibold text-muted block mb-2">
                                Preferred Sourcing Divisions
                            </label>
                            <div className="flex flex-wrap gap-2">
                                {DIVISIONS.map((div) => {
                                    const active = prefs.preferredDivisions.includes(div);
                                    return (
                                        <button
                                            key={div}
                                            type="button"
                                            onClick={() => toggleDivision(div)}
                                            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                                                active
                                                    ? 'border-accent bg-accent/15 text-accent font-semibold'
                                                    : 'border-border bg-surface-secondary/40 text-muted hover:text-foreground'
                                            }`}
                                        >
                                            {div}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-border pt-4">
                            <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={prefs.searchHistoryOptIn}
                                    onChange={(e) =>
                                        setPrefs((prev) => ({
                                            ...prev,
                                            searchHistoryOptIn: e.target.checked,
                                        }))
                                    }
                                    className="accent-accent"
                                />
                                <span>Use my search history to personalize recommendations</span>
                            </label>

                            <div className="flex items-center gap-2">
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onPress={handleClearHistory}
                                    isDisabled={saving}
                                    className="text-xs"
                                >
                                    <Trash2 className="size-3.5 mr-1" />
                                    Clear History
                                </Button>
                                <Button
                                    size="sm"
                                    onPress={handleSave}
                                    isDisabled={saving}
                                    className="bg-accent text-accent-foreground text-xs font-semibold"
                                >
                                    {saving ? 'Saving...' : 'Save Preferences'}
                                </Button>
                            </div>
                        </div>
                    </>
                )}
            </Card.Content>
        </Card>
    );
}
