'use client';

import { useEffect, useState } from 'react';
import { Loader2, Percent } from 'lucide-react';
import toast from 'react-hot-toast';
import {
    getCommissionSettings,
    updateCommissionSettings,
} from '@/features/administration';

export default function AdminCommissionSettingsPage() {
    const [rateBps, setRateBps] = useState(500);
    const [deliveryFeeMinor, setDeliveryFeeMinor] = useState(0);
    const [reason, setReason] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        const controller = new AbortController();
        getCommissionSettings(controller.signal)
            .then((cfg) => {
                setRateBps(Number(cfg.rateBps ?? 0));
                setDeliveryFeeMinor(Number(cfg.deliveryFeeMinor ?? 0));
            })
            .catch((err) => {
                if (err?.name !== 'AbortError') {
                    toast.error('Failed to load commission settings');
                }
            })
            .finally(() => setLoading(false));
        return () => controller.abort();
    }, []);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            const updated = await updateCommissionSettings({
                rateBps,
                deliveryFeeMinor,
                ...(reason.trim().length >= 3 ? { reason: reason.trim() } : {}),
            });
            setRateBps(Number(updated.rateBps ?? rateBps));
            setDeliveryFeeMinor(Number(updated.deliveryFeeMinor ?? deliveryFeeMinor));
            setReason('');
            toast.success('Commission & delivery settings updated');
        } catch (err: any) {
            toast.error(err?.message || 'Failed to update settings');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="max-w-xl space-y-6">
            <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent">
                    <Percent className="size-4" />
                    <span>PLATFORM FEE CONFIGURATION</span>
                </div>
                <h1 className="mt-1 font-display text-2xl font-bold text-foreground">
                    Commission &amp; Delivery Settings
                </h1>
            </div>

            {loading ? (
                <div className="flex items-center gap-2 py-8 text-xs text-muted">
                    <Loader2 className="size-4 animate-spin" />
                    <span>Loading current configuration...</span>
                </div>
            ) : (
                <form
                    onSubmit={handleSave}
                    className="rounded border border-border bg-surface p-6 space-y-4 text-xs"
                >
                    <div>
                        <label className="font-semibold text-foreground block mb-1">
                            Commission Rate (bps — e.g. 500 = 5.00%)
                        </label>
                        <input
                            type="number"
                            min={0}
                            max={10000}
                            value={rateBps}
                            onChange={(e) => setRateBps(Number(e.target.value))}
                            className="w-full rounded border border-border bg-background px-3 py-2 text-foreground"
                        />
                        <p className="text-[11px] text-muted mt-1">
                            Effective rate: {(rateBps / 100).toFixed(2)}%
                        </p>
                    </div>

                    <div>
                        <label className="font-semibold text-foreground block mb-1">
                            Standard Delivery Fee (minor units / paisa)
                        </label>
                        <input
                            type="number"
                            min={0}
                            max={1000000}
                            value={deliveryFeeMinor}
                            onChange={(e) => setDeliveryFeeMinor(Number(e.target.value))}
                            className="w-full rounded border border-border bg-background px-3 py-2 text-foreground"
                        />
                    </div>

                    <div>
                        <label className="font-semibold text-foreground block mb-1">
                            Audit Reason (optional)
                        </label>
                        <input
                            type="text"
                            placeholder="Reason for fee adjustment"
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            className="w-full rounded border border-border bg-background px-3 py-2 text-foreground"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={saving}
                        className="rounded bg-accent px-5 py-2 font-semibold text-accent-foreground hover:opacity-90 cursor-pointer"
                    >
                        {saving ? 'Saving...' : 'Save Settings'}
                    </button>
                </form>
            )}
        </div>
    );
}
