'use client';

import { useCallback, useState, type FormEvent } from 'react';
import { Button, Card } from '@heroui/react';
import { BadgePercent, Info } from 'lucide-react';
import toast from 'react-hot-toast';
import {
    ForbiddenState,
    LoadingSkeleton,
    RetryableError,
} from '@/components/common/feedback';
import { useBffQuery } from '@/hooks/useBffQuery';
import { formatBdtMinor } from '@/lib/api/contracts';
import {
    getAdminCommissionSettings,
    updateAdminCommissionSettings,
} from '@/features/payments-commission/api';
import {
    computeCommissionPreviewMinor,
    formatBpsPercent,
    validateCommissionBps,
} from '@/features/payments-commission/schemas';

const SRS_EXAMPLE_MINOR = 5_000_000; // ৳50,000.00

export function AdminCommissionSettingsClient() {
    const fetcher = useCallback(
        (signal: AbortSignal) => getAdminCommissionSettings(signal),
        [],
    );
    const { data, isLoading, error, errorStatus, refetch, setData } =
        useBffQuery(fetcher);

    const [draftBps, setDraftBps] = useState<string>('');
    const [reason, setReason] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    const activeBps = data?.rateBps ?? 800;
    const editedBps =
        draftBps.trim() !== '' ? Number.parseInt(draftBps, 10) : activeBps;
    const previewValid = Number.isInteger(editedBps) && editedBps >= 0 && editedBps <= 10000;
    const preview = computeCommissionPreviewMinor(
        SRS_EXAMPLE_MINOR,
        previewValid ? editedBps : activeBps,
    );

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const targetBps =
            draftBps.trim() !== '' ? Number.parseInt(draftBps, 10) : activeBps;
        const validationError = validateCommissionBps(targetBps);
        if (validationError) {
            toast.error(validationError);
            return;
        }

        setIsSaving(true);
        try {
            const updated = await updateAdminCommissionSettings(
                targetBps,
                reason,
            );
            setData(updated);
            setDraftBps('');
            setReason('');
            toast.success(
                `Platform commission updated to ${formatBpsPercent(updated.rateBps)}.`,
            );
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : 'Unable to update commission settings.',
            );
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="pb-2 border-b border-border/60">
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
                    Platform Commission Settings
                </h1>
                <p className="text-sm text-muted">
                    Configure basis points (`0–10000`) applied to product subtotals on future checkouts. Delivery charges are never commissioned.
                </p>
            </div>

            {isLoading ? (
                <LoadingSkeleton
                    variant="detail"
                    label="Loading commission settings"
                />
            ) : errorStatus === 403 ? (
                <ForbiddenState
                    title="Commission configuration restricted"
                    description="Only authorized administrators can configure platform commission rates."
                    backHref="/dashboard"
                    backLabel="Return to Dashboard"
                />
            ) : error ? (
                <RetryableError
                    title="Unable to load commission settings"
                    message={error}
                    onRetry={refetch}
                />
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <Card
                        variant="default"
                        className="lg:col-span-7 border border-border bg-surface"
                    >
                        <Card.Header className="px-6 pt-5 pb-2 border-b border-border/60">
                            <Card.Title className="font-display text-base font-bold text-foreground flex items-center gap-2">
                                <BadgePercent className="size-4 text-accent" />
                                <span>Commission Basis Points (bps)</span>
                            </Card.Title>
                            <Card.Description className="text-xs text-muted">
                                Current active rate:{' '}
                                <strong className="text-foreground font-mono">
                                    {activeBps} bps ({formatBpsPercent(activeBps)})
                                </strong>
                                {data?.updatedAt
                                    ? ` · Last updated ${data.updatedAt.slice(0, 10)}`
                                    : ''}
                            </Card.Description>
                        </Card.Header>
                        <Card.Content className="px-6 py-5">
                            <form
                                onSubmit={handleSubmit}
                                className="space-y-4 text-xs"
                            >
                                <div className="space-y-1.5">
                                    <label
                                        htmlFor="commission-bps-input"
                                        className="block font-semibold text-foreground"
                                    >
                                        New Rate in Basis Points (100 bps = 1%)
                                    </label>
                                    <div className="flex items-center gap-3">
                                        <input
                                            id="commission-bps-input"
                                            type="number"
                                            min={0}
                                            max={10000}
                                            step={1}
                                            disabled={isSaving}
                                            placeholder={String(activeBps)}
                                            value={draftBps}
                                            onChange={(e) =>
                                                setDraftBps(e.target.value)
                                            }
                                            className="w-40 rounded border border-border bg-background px-3 py-2 font-mono text-sm text-foreground focus:border-accent focus:outline-none"
                                        />
                                        <span className="font-mono text-sm font-semibold text-accent">
                                            {previewValid
                                                ? formatBpsPercent(editedBps)
                                                : 'Invalid range'}
                                        </span>
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <label
                                        htmlFor="commission-reason-input"
                                        className="block font-semibold text-foreground"
                                    >
                                        Audit Note (Optional)
                                    </label>
                                    <input
                                        id="commission-reason-input"
                                        type="text"
                                        maxLength={240}
                                        disabled={isSaving}
                                        value={reason}
                                        onChange={(e) =>
                                            setReason(e.target.value)
                                        }
                                        placeholder="Reason recorded in admin audit log..."
                                        className="w-full rounded border border-border bg-background px-3 py-2 text-xs text-foreground focus:border-accent focus:outline-none"
                                    />
                                </div>

                                <div className="flex items-start gap-2 rounded border border-border/70 bg-surface-secondary/40 p-3 text-muted">
                                    <Info className="size-4 shrink-0 text-accent mt-0.5" />
                                    <span>
                                        Rate changes apply to <strong>future</strong> orders only. Existing checkout allocations preserve their snapshotted commission rate.
                                    </span>
                                </div>

                                <div className="flex justify-end">
                                    <Button
                                        type="submit"
                                        size="sm"
                                        variant="primary"
                                        isDisabled={isSaving}
                                        className="bg-accent text-accent-foreground hover:bg-accent-hover font-semibold"
                                    >
                                        {isSaving
                                            ? 'Saving Rate...'
                                            : 'Update Commission Rate'}
                                    </Button>
                                </div>
                            </form>
                        </Card.Content>
                    </Card>

                    <Card
                        variant="default"
                        className="lg:col-span-5 border border-border bg-surface"
                    >
                        <Card.Header className="px-6 pt-5 pb-2 border-b border-border/60">
                            <Card.Title className="font-display text-base font-bold text-foreground">
                                SRS Calculation Preview
                            </Card.Title>
                            <Card.Description className="text-xs text-muted">
                                Illustrative split on a ৳50,000.00 product subtotal (at{' '}
                                {formatBpsPercent(
                                    previewValid ? editedBps : activeBps,
                                )}
                                ).
                            </Card.Description>
                        </Card.Header>
                        <Card.Content className="px-6 py-5 space-y-3 text-xs">
                            <div className="flex justify-between">
                                <span className="text-muted">Product Value</span>
                                <span className="font-mono font-semibold text-foreground">
                                    {formatBdtMinor(SRS_EXAMPLE_MINOR)}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted">
                                    Platform Commission
                                </span>
                                <span className="font-mono font-semibold text-foreground">
                                    {formatBdtMinor(preview.commissionMinor)}
                                </span>
                            </div>
                            <div className="flex justify-between pt-2 border-t border-border/60 text-sm font-bold">
                                <span>Farmer Amount</span>
                                <span className="font-mono text-success">
                                    {formatBdtMinor(preview.farmerAmountMinor)}
                                </span>
                            </div>
                        </Card.Content>
                    </Card>
                </div>
            )}
        </div>
    );
}
