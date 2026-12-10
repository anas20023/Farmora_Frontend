'use client';

import { useEffect, useState } from 'react';
import { Loader2, Truck, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import {
    assignAdminDelivery,
    listAdminDeliveries,
    updateAdminDeliveryStatus,
    type AdminDeliveryRecord,
} from '@/features/administration';

const STATUS_OPTIONS = [
    'ALL',
    'PENDING',
    'ASSIGNED',
    'DISPATCHED',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
    'FAILED',
    'CANCELLED',
];

export default function AdminDeliveriesPage() {
    const [deliveries, setDeliveries] = useState<AdminDeliveryRecord[]>([]);
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [loading, setLoading] = useState(true);
    // The filter whose results are currently displayed. While this differs
    // from `statusFilter`, the list is stale and a reload is in flight.
    const [loadedFilter, setLoadedFilter] = useState('ALL');
    const [editingId, setEditingId] = useState<string | null>(null);
    const [partnerName, setPartnerName] = useState('');
    const [partnerContact, setPartnerContact] = useState('');
    const [trackingNumber, setTrackingNumber] = useState('');
    const [submitting, setSubmitting] = useState(false);
    // The transition the admin has selected per delivery. The backend's
    // `allowedTargetStatuses` is the only source of legal targets, so the
    // selection is always a member of that list.
    const [targetStatusById, setTargetStatusById] = useState<
        Record<string, string>
    >({});

    const load = async (signal?: AbortSignal) => {
        // Effect-driven loads must not setState synchronously (the
        // react-hooks/set-state-in-effect rule). The stale-list state is
        // derived from `loadedFilter !== statusFilter` instead.
        try {
            const res = await listAdminDeliveries(
                { status: statusFilter, limit: 50 },
                signal,
            );
            setDeliveries(res.data);
            setLoadedFilter(statusFilter);
        } catch (err: unknown) {
            if (!(err instanceof Error) || err.name !== 'AbortError') {
                toast.error(
                    err instanceof Error
                        ? err.message
                        : 'Failed to load deliveries',
                );
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const controller = new AbortController();
        // `load` only setStates after its await, so it cannot cause a
        // synchronous cascading render. The rule is a static approximation.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        load(controller.signal);
        return () => controller.abort();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [statusFilter]);

    const isRefreshing = loadedFilter !== statusFilter;

    /**
     * Explicit reload triggered by a user action (refresh button or after a
     * mutation). Unlike the effect-driven load this may set the loading flag
     * synchronously, because it runs in an event handler.
     */
    const refresh = async () => {
        setLoading(true);
        await load();
    };

    const handleAssign = async (id: string) => {
        if (!partnerName.trim() || !trackingNumber.trim()) {
            toast.error('Partner name and tracking number are required');
            return;
        }
        setSubmitting(true);
        try {
            await assignAdminDelivery(id, {
                partnerName: partnerName.trim(),
                ...(partnerContact.trim()
                    ? { partnerContact: partnerContact.trim() }
                    : {}),
                trackingNumber: trackingNumber.trim(),
            });
            toast.success('Delivery partner assigned');
            setEditingId(null);
            setPartnerName('');
            setPartnerContact('');
            setTrackingNumber('');
            await refresh();
        } catch (err: unknown) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : 'Failed to assign delivery',
            );
        } finally {
            setSubmitting(false);
        }
    };

    const handleStatusUpdate = async (id: string) => {
        const delivery = deliveries.find((d) => d.id === id);
        const allowed = delivery?.readiness?.allowedTargetStatuses ?? [];
        // Only the backend's allowed target statuses are ever offered, so a
        // stale or tampered selection can never bypass the state machine.
        const selected = targetStatusById[id];
        const nextStatus =
            selected && allowed.includes(selected)
                ? selected
                : allowed[0];
        if (!nextStatus) {
            toast.error(
                delivery?.readiness?.blockedMessage ??
                    'No valid delivery transition is available for this delivery.',
            );
            return;
        }
        setSubmitting(true);
        try {
            await updateAdminDeliveryStatus(id, { targetStatus: nextStatus });
            toast.success(`Status updated to ${nextStatus}`);
            setEditingId(null);
            await refresh();
        } catch (err: unknown) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : 'Failed to update delivery status',
            );
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent">
                        <Truck className="size-4" />
                        <span>LOGISTICS &amp; DISPATCH</span>
                    </div>
                    <h1 className="mt-1 font-display text-2xl font-bold text-foreground">
                        Delivery Management
                    </h1>
                </div>

                <div className="flex items-center gap-2 text-xs">
                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        aria-label="Filter delivery status"
                        className="rounded border border-border bg-surface px-3 py-1.5 text-foreground"
                    >
                        {STATUS_OPTIONS.map((s) => (
                            <option key={s} value={s}>
                                {s}
                            </option>
                        ))}
                    </select>
                    <button
                        type="button"
                        onClick={() => refresh()}
                        className="inline-flex items-center gap-1 rounded border border-border bg-surface px-3 py-1.5 text-foreground hover:bg-surface-secondary cursor-pointer"
                    >
                        <RefreshCw className="size-3.5" />
                        <span>Refresh</span>
                    </button>
                </div>
            </div>

            {loading || isRefreshing ? (
                <div className="flex items-center justify-center gap-2 py-12 text-xs text-muted">
                    <Loader2 className="size-4 animate-spin" />
                    <span>Loading deliveries...</span>
                </div>
            ) : deliveries.length === 0 ? (
                <div className="rounded border border-border bg-surface p-8 text-center text-xs text-muted">
                    No deliveries match the selected filter.
                </div>
            ) : (
                <div className="space-y-3">
                    {deliveries.map((d) => (
                        <div
                            key={d.id}
                            className="rounded border border-border bg-surface p-4 space-y-3 text-xs"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <span className="font-bold text-foreground">
                                        Order: {d.order?.orderNumber || d.orderId}
                                    </span>
                                    <span className="ml-2 rounded bg-accent/10 px-2 py-0.5 font-semibold text-accent">
                                        {d.status}
                                    </span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() =>
                                        setEditingId(editingId === d.id ? null : d.id)
                                    }
                                    className="rounded border border-border px-3 py-1 font-semibold text-foreground hover:bg-surface-secondary cursor-pointer"
                                >
                                    {editingId === d.id ? 'Close' : 'Manage'}
                                </button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-muted">
                                <div>Partner: {d.partnerName || 'Unassigned'}</div>
                                <div>Contact: {d.partnerContact || '—'}</div>
                                <div>Tracking: {d.trackingNumber || '—'}</div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-muted">
                                <div>Farmer: {d.order?.farmerName || '—'}</div>
                                <div>
                                    Buyer:{' '}
                                    {d.order?.customer?.name || '—'}
                                </div>
                                <div>
                                    Payment:{' '}
                                    {d.order?.paymentStatus || 'UNKNOWN'}
                                </div>
                                <div>
                                    Order status: {d.order?.status || '—'}
                                </div>
                            </div>

                            {d.readiness?.blockedMessage ? (
                                <p
                                    role="alert"
                                    className="rounded border border-warning/30 bg-warning/10 px-2.5 py-1.5 text-xs text-warning"
                                >
                                    {d.readiness.blockedMessage}
                                </p>
                            ) : null}

                            {editingId === d.id && (
                                <div className="border-t border-border pt-3 grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <div className="font-semibold text-foreground">
                                            Assign Partner
                                        </div>
                                        <input
                                            type="text"
                                            placeholder="Partner Name"
                                            value={partnerName}
                                            onChange={(e) => setPartnerName(e.target.value)}
                                            className="w-full rounded border border-border bg-background px-2.5 py-1.5 text-foreground"
                                        />
                                        <input
                                            type="text"
                                            placeholder="Partner Contact (optional)"
                                            value={partnerContact}
                                            onChange={(e) => setPartnerContact(e.target.value)}
                                            className="w-full rounded border border-border bg-background px-2.5 py-1.5 text-foreground"
                                        />
                                        <input
                                            type="text"
                                            placeholder="Tracking Number"
                                            value={trackingNumber}
                                            onChange={(e) => setTrackingNumber(e.target.value)}
                                            className="w-full rounded border border-border bg-background px-2.5 py-1.5 text-foreground"
                                        />
                                        <button
                                            type="button"
                                            disabled={submitting}
                                            onClick={() => handleAssign(d.id)}
                                            className="rounded bg-accent px-3 py-1.5 font-semibold text-accent-foreground hover:opacity-90 cursor-pointer"
                                        >
                                            Assign Delivery
                                        </button>
                                    </div>

                                    <div className="space-y-2">
                                        <div className="font-semibold text-foreground">
                                            Update Lifecycle Status
                                        </div>
                                        {/*
                                         * The backend `readiness` block is the
                                         * single source of truth for which
                                         * transitions are legal. The UI must not
                                         * duplicate the transition rules.
                                         */}
                                        {d.readiness?.blockedMessage ? (
                                            <p
                                                role="alert"
                                                className="rounded border border-warning/30 bg-warning/10 px-2.5 py-1.5 text-xs text-warning"
                                            >
                                                {d.readiness.blockedMessage}
                                            </p>
                                        ) : null}
                                        <select
                                            value={
                                                targetStatusById[d.id] ??
                                                d.readiness
                                                    ?.allowedTargetStatuses[0] ??
                                                ''
                                            }
                                            onChange={(e) =>
                                                setTargetStatusById((prev) => ({
                                                    ...prev,
                                                    [d.id]: e.target.value,
                                                }))
                                            }
                                            disabled={
                                                submitting ||
                                                !d.readiness?.allowedTargetStatuses.length
                                            }
                                            aria-label={`Next status for delivery ${d.id}`}
                                            className="w-full rounded border border-border bg-background px-2.5 py-1.5 text-foreground disabled:opacity-60"
                                        >
                                            {(d.readiness?.allowedTargetStatuses ?? []).length ===
                                            0 ? (
                                                <option value="">
                                                    No transitions available
                                                </option>
                                            ) : null}
                                            {(d.readiness?.allowedTargetStatuses ?? []).map(
                                                (s) => (
                                                    <option key={s} value={s}>
                                                        {s}
                                                    </option>
                                                ),
                                            )}
                                        </select>
                                        <button
                                            type="button"
                                            disabled={
                                                submitting ||
                                                !d.readiness?.allowedTargetStatuses.length
                                            }
                                            onClick={() => handleStatusUpdate(d.id)}
                                            className="rounded bg-foreground px-3 py-1.5 font-semibold text-background hover:opacity-90 cursor-pointer disabled:opacity-60"
                                        >
                                            Update Status
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
