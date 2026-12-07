'use client';

import { useState, type FormEvent } from 'react';
import { Button, Card } from '@heroui/react';
import { AlertTriangle, CheckCircle2, PackageCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { confirmCropCycleHarvest } from '@/features/crops-cultivation/api';
import {
    HARVEST_UNIT_OPTIONS,
    validateHarvestConfirmationInput,
} from '@/features/crops-cultivation/schemas';
import type {
    CropCycleRecord,
    HarvestRecord,
} from '@/features/crops-cultivation/types';

interface HarvestSummaryProps {
    cycle: CropCycleRecord;
    onConfirmed: (record: HarvestRecord) => void;
}

export function HarvestSummary({ cycle, onConfirmed }: HarvestSummaryProps) {
    const existing = cycle.harvestRecord;
    const [actualQuantity, setActualQuantity] = useState('');
    const [unit, setUnit] = useState<string>(
        cycle.reservedUnit ?? HARVEST_UNIT_OPTIONS[0],
    );
    const [harvestDate, setHarvestDate] = useState(
        () => new Date().toISOString().slice(0, 10),
    );
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const reservedNum = cycle.reservedQuantity
        ? Number.parseFloat(cycle.reservedQuantity)
        : 0;
    const enteredNum = Number.parseFloat(actualQuantity);
    const hasReservationShortage =
        Number.isFinite(reservedNum) &&
        reservedNum > 0 &&
        Number.isFinite(enteredNum) &&
        enteredNum >= 0 &&
        enteredNum < reservedNum;

    const handleConfirm = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setErrorMessage(null);

        const validationError = validateHarvestConfirmationInput({
            actualQuantity,
            unit,
            harvestDate,
            plantingDate: cycle.plantingDate,
        });

        if (validationError) {
            setErrorMessage(validationError);
            return;
        }

        setIsSubmitting(true);
        try {
            const record = await confirmCropCycleHarvest(cycle.id, {
                actualQuantity: actualQuantity.trim(),
                unit,
                harvestDate,
            });
            toast.success('Harvest quantity confirmed and logged.');
            onConfirmed(record);
        } catch (err) {
            const msg =
                err instanceof Error
                    ? err.message
                    : 'Could not confirm harvest.';
            setErrorMessage(msg);
            toast.error(msg);
        } finally {
            setIsSubmitting(false);
        }
    };

    if (existing) {
        return (
            <Card variant="default" className="border border-success/40 bg-surface">
                <Card.Header className="px-6 pt-5 pb-3 border-b border-border/60">
                    <Card.Title className="font-display text-lg font-bold text-foreground flex items-center gap-2">
                        <CheckCircle2 className="size-5 text-success" />
                        <span>Confirmed Harvest Record</span>
                    </Card.Title>
                </Card.Header>
                <Card.Content className="px-6 py-5 space-y-4">
                    <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                        <div className="rounded border border-border/60 bg-surface-secondary/40 p-3">
                            <dt className="text-muted">Actual Harvested Yield</dt>
                            <dd className="mt-1 font-display text-xl font-bold text-foreground">
                                {existing.actualQuantity} {existing.unit}
                            </dd>
                        </div>
                        <div className="rounded border border-border/60 bg-surface-secondary/40 p-3">
                            <dt className="text-muted">Harvest Date</dt>
                            <dd className="mt-1 font-semibold text-sm text-foreground">
                                {existing.harvestDate}
                            </dd>
                        </div>
                        <div className="rounded border border-border/60 bg-surface-secondary/40 p-3">
                            <dt className="text-muted">Fulfillment Status</dt>
                            <dd className="mt-1 font-semibold text-sm text-foreground">
                                {existing.shortageFlagged
                                    ? 'Shortage Flagged for Reconciliation'
                                    : 'Ready for Allocation'}
                            </dd>
                        </div>
                    </dl>

                    {existing.shortageFlagged ? (
                        <div
                            role="alert"
                            className="flex items-start gap-2.5 rounded-md border border-warning/40 bg-warning/10 p-3 text-xs text-foreground"
                        >
                            <AlertTriangle className="size-4 shrink-0 text-warning mt-0.5" />
                            <span>
                                Confirmed yield is lower than pre-order commitments
                                {existing.committedQuantity
                                    ? ` (${existing.committedQuantity} ${existing.unit} committed)`
                                    : ''}
                                . Packing is paused until manual order reconciliation is completed.
                            </span>
                        </div>
                    ) : null}
                </Card.Content>
            </Card>
        );
    }

    return (
        <Card variant="default" className="border border-border bg-surface">
            <Card.Header className="px-6 pt-5 pb-3 border-b border-border/60">
                <Card.Title className="font-display text-lg font-bold text-foreground flex items-center gap-2">
                    <PackageCheck className="size-5 text-accent" />
                    <span>Confirm Final Harvest Yield</span>
                </Card.Title>
                <Card.Description className="text-xs sm:text-sm text-muted">
                    Harvest yield can be recorded once per crop cycle. Recording harvest does not automatically publish an unapproved marketplace listing.
                </Card.Description>
            </Card.Header>

            <Card.Content className="px-6 py-5">
                <form onSubmit={handleConfirm} className="space-y-4">
                    {errorMessage ? (
                        <div
                            role="alert"
                            className="rounded border border-danger/30 bg-danger/10 p-3 text-xs text-danger"
                        >
                            {errorMessage}
                        </div>
                    ) : null}

                    {reservedNum > 0 ? (
                        <div className="rounded-md border border-border bg-surface-secondary/40 p-3 text-xs text-muted">
                            Active pre-order reservations for this cycle:{' '}
                            <strong className="text-foreground">
                                {cycle.reservedQuantity} {cycle.reservedUnit ?? unit}
                            </strong>
                            .
                        </div>
                    ) : null}

                    {hasReservationShortage ? (
                        <div
                            role="alert"
                            className="flex items-start gap-2.5 rounded-md border border-warning/40 bg-warning/10 p-3 text-xs text-foreground"
                        >
                            <AlertTriangle className="size-4 shrink-0 text-warning mt-0.5" />
                            <span>
                                Entered harvest quantity ({actualQuantity} {unit}) is below existing reservations ({cycle.reservedQuantity} {cycle.reservedUnit ?? unit}). Submitting will flag a fulfillment exception for manual order reconciliation.
                            </span>
                        </div>
                    ) : null}

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                            <label
                                htmlFor="harvest-qty"
                                className="block text-xs font-semibold text-muted mb-1.5"
                            >
                                Actual Quantity{' '}
                                <span className="text-danger">*</span>
                            </label>
                            <input
                                id="harvest-qty"
                                type="number"
                                step="any"
                                min="0.01"
                                required
                                value={actualQuantity}
                                onChange={(e) =>
                                    setActualQuantity(e.target.value)
                                }
                                placeholder="e.g. 1250"
                                className="w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="harvest-unit"
                                className="block text-xs font-semibold text-muted mb-1.5"
                            >
                                Unit <span className="text-danger">*</span>
                            </label>
                            <select
                                id="harvest-unit"
                                value={unit}
                                onChange={(e) => setUnit(e.target.value)}
                                className="w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                            >
                                {HARVEST_UNIT_OPTIONS.map((opt) => (
                                    <option key={opt} value={opt}>
                                        {opt}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label
                                htmlFor="harvest-date"
                                className="block text-xs font-semibold text-muted mb-1.5"
                            >
                                Harvest Date <span className="text-danger">*</span>
                            </label>
                            <input
                                id="harvest-date"
                                type="date"
                                required
                                min={cycle.plantingDate}
                                value={harvestDate}
                                onChange={(e) => setHarvestDate(e.target.value)}
                                className="w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                            />
                        </div>
                    </div>

                    <div className="flex justify-end pt-2">
                        <Button
                            type="submit"
                            variant="primary"
                            size="sm"
                            isDisabled={isSubmitting}
                            className="bg-accent text-accent-foreground hover:bg-accent-hover font-semibold gap-1.5"
                        >
                            <CheckCircle2 className="size-4" />
                            <span>
                                {isSubmitting
                                    ? 'Recording Harvest…'
                                    : 'Confirm Harvest Record'}
                            </span>
                        </Button>
                    </div>
                </form>
            </Card.Content>
        </Card>
    );
}
