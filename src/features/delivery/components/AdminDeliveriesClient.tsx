'use client';

import { useCallback, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Button, Card } from '@heroui/react';
import { Plus, Truck, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import {
    EmptyState,
    ForbiddenState,
    LoadingSkeleton,
    RetryableError,
    StatusBadge,
} from '@/components/common/feedback';
import { useBffQuery } from '@/hooks/useBffQuery';
import type { DeliveryStatus } from '@/lib/api/contracts';
import {
    assignAdminDeliveryPartner,
    createAdminDeliveryPartner,
    getAdminDeliveries,
    getAdminDeliveryPartners,
    updateAdminDeliveryStatus,
} from '@/features/delivery/api';
import {
    DELIVERY_STATUS_FILTER_OPTIONS,
    validateDeliveryPartnerInput,
} from '@/features/delivery/schemas';

export function AdminDeliveriesClient() {
    const [statusFilter, setStatusFilter] = useState<string>('ALL');
    const [page, setPage] = useState(1);
    const [selectedPartners, setSelectedPartners] = useState<
        Record<string, string>
    >({});
    const [busyDeliveryId, setBusyDeliveryId] = useState<string | null>(null);

    const [partnerName, setPartnerName] = useState('');
    const [partnerContact, setPartnerContact] = useState('');
    const [isCreatingPartner, setIsCreatingPartner] = useState(false);

    const deliveriesFetcher = useCallback(
        (signal: AbortSignal) =>
            getAdminDeliveries(
                { status: statusFilter, page, limit: 20 },
                signal,
            ),
        [statusFilter, page],
    );

    const partnersFetcher = useCallback(
        (signal: AbortSignal) => getAdminDeliveryPartners(signal),
        [],
    );

    const {
        data: deliveriesPage,
        isLoading,
        error,
        errorStatus,
        refetch: refetchDeliveries,
    } = useBffQuery(deliveriesFetcher);

    const {
        data: partners,
        isLoading: isLoadingPartners,
        refetch: refetchPartners,
    } = useBffQuery(partnersFetcher);

    const deliveries = deliveriesPage?.data ?? [];
    const meta = deliveriesPage?.meta ?? { page: 1, limit: 20, total: 0 };
    const totalPages = Math.max(1, Math.ceil(meta.total / meta.limit));
    const partnerList = (partners ?? []).filter((p) => p.active !== false);

    const handleAssign = async (deliveryId: string, defaultPartnerId?: string | null) => {
        const partnerId = selectedPartners[deliveryId] ?? defaultPartnerId ?? '';
        if (!partnerId) {
            toast.error('Select a delivery partner before assigning.');
            return;
        }
        setBusyDeliveryId(deliveryId);
        try {
            await assignAdminDeliveryPartner(deliveryId, partnerId);
            toast.success('Delivery partner assigned.');
            refetchDeliveries();
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : 'Unable to assign delivery partner.',
            );
        } finally {
            setBusyDeliveryId(null);
        }
    };

    const handleStatusTransition = async (
        deliveryId: string,
        targetStatus: DeliveryStatus,
    ) => {
        setBusyDeliveryId(deliveryId);
        try {
            await updateAdminDeliveryStatus(deliveryId, targetStatus);
            toast.success(`Delivery updated to ${targetStatus}.`);
            refetchDeliveries();
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : 'Unable to update delivery status.',
            );
        } finally {
            setBusyDeliveryId(null);
        }
    };

    const handleCreatePartner = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const errMsg = validateDeliveryPartnerInput({
            name: partnerName,
            contact: partnerContact,
        });
        if (errMsg) {
            toast.error(errMsg);
            return;
        }

        setIsCreatingPartner(true);
        try {
            await createAdminDeliveryPartner({
                name: partnerName.trim(),
                contact: partnerContact.trim(),
                active: true,
            });
            toast.success('Delivery partner registered.');
            setPartnerName('');
            setPartnerContact('');
            refetchPartners();
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : 'Unable to register delivery partner.',
            );
        } finally {
            setIsCreatingPartner(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="pb-2 border-b border-border/60">
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
                    Delivery Operations & Partners
                </h1>
                <p className="text-sm text-muted">
                    Assign verified orders to logistics partners and dispatch shipments once farmers mark orders Packed.
                </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Deliveries Queue */}
                <div className="lg:col-span-8 space-y-4">
                    <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-surface p-3 sm:p-4 text-xs">
                        <label
                            htmlFor="admin-delivery-status"
                            className="font-semibold text-muted"
                        >
                            Delivery Status:
                        </label>
                        <select
                            id="admin-delivery-status"
                            value={statusFilter}
                            onChange={(e) => {
                                setStatusFilter(e.target.value);
                                setPage(1);
                            }}
                            className="rounded border border-border bg-background px-2.5 py-1.5 text-foreground focus:border-accent focus:outline-none"
                        >
                            {DELIVERY_STATUS_FILTER_OPTIONS.map((opt) => (
                                <option key={opt} value={opt}>
                                    {opt === 'ALL' ? 'All Deliveries' : opt}
                                </option>
                            ))}
                        </select>
                    </div>

                    {isLoading ? (
                        <LoadingSkeleton
                            variant="list"
                            count={4}
                            label="Loading delivery queue"
                        />
                    ) : errorStatus === 403 ? (
                        <ForbiddenState
                            title="Delivery operations restricted"
                            description="Only administrators can manage delivery partner assignment and dispatch status."
                            backHref="/dashboard"
                            backLabel="Return to Dashboard"
                        />
                    ) : error ? (
                        <RetryableError
                            title="Unable to load deliveries"
                            message={error}
                            onRetry={refetchDeliveries}
                        />
                    ) : deliveries.length === 0 ? (
                        <EmptyState
                            title="No deliveries match this filter"
                            description="Confirmed orders and packed shipments will appear here for partner assignment."
                            icon={<Truck className="size-6 text-accent" />}
                        />
                    ) : (
                        <div className="space-y-3">
                            {deliveries.map((item) => {
                                const isBusy = busyDeliveryId === item.id;
                                const canDispatch =
                                    item.status === 'UNASSIGNED' ||
                                    item.status === 'ASSIGNED';
                                const canComplete =
                                    item.status === 'OUT_FOR_DELIVERY';

                                return (
                                    <article
                                        key={item.id}
                                        className="rounded-lg border border-border bg-surface p-4 sm:p-5 space-y-3 text-xs"
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <Link
                                                    href={`/dashboard/admin/orders/${item.orderId}`}
                                                    className="font-mono text-sm font-bold text-accent hover:underline"
                                                >
                                                    Order #
                                                    {item.orderId.slice(0, 8)}
                                                </Link>
                                                <StatusBadge
                                                    status={item.status}
                                                />
                                                {item.orderStatus ? (
                                                    <StatusBadge
                                                        status={item.orderStatus}
                                                        label={`Order: ${item.orderStatus}`}
                                                    />
                                                ) : null}
                                            </div>
                                            <span className="text-muted">
                                                Updated{' '}
                                                {item.updatedAt.slice(0, 10)}
                                            </span>
                                        </div>

                                        <div className="text-muted">
                                            {item.farmerName
                                                ? `Farmer: ${item.farmerName} · `
                                                : ''}
                                            {item.customerName
                                                ? `Customer: ${item.customerName} · `
                                                : ''}
                                            {item.city || item.district
                                                ? `Destination: ${[item.city, item.district].filter(Boolean).join(', ')}`
                                                : 'Scoped destination on order'}
                                        </div>

                                        {item.status !== 'DELIVERED' &&
                                        item.status !== 'CANCELLED' ? (
                                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-border/60">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <select
                                                        aria-label={`Select partner for order ${item.orderId}`}
                                                        disabled={
                                                            isBusy ||
                                                            isLoadingPartners
                                                        }
                                                        value={
                                                            selectedPartners[
                                                                item.id
                                                            ] ??
                                                            item.partnerId ??
                                                            ''
                                                        }
                                                        onChange={(e) =>
                                                            setSelectedPartners(
                                                                (prev) => ({
                                                                    ...prev,
                                                                    [item.id]:
                                                                        e.target
                                                                            .value,
                                                                }),
                                                            )
                                                        }
                                                        className="rounded border border-border bg-background px-2.5 py-1.5 text-foreground focus:border-accent focus:outline-none"
                                                    >
                                                        <option value="">
                                                            Select Partner...
                                                        </option>
                                                        {partnerList.map(
                                                            (partner) => (
                                                                <option
                                                                    key={
                                                                        partner.id
                                                                    }
                                                                    value={
                                                                        partner.id
                                                                    }
                                                                >
                                                                    {
                                                                        partner.name
                                                                    }
                                                                </option>
                                                            ),
                                                        )}
                                                    </select>
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        isDisabled={isBusy}
                                                        onPress={() =>
                                                            handleAssign(
                                                                item.id,
                                                                item.partnerId,
                                                            )
                                                        }
                                                    >
                                                        Assign
                                                    </Button>
                                                </div>

                                                <div className="flex flex-wrap items-center gap-2">
                                                    {canDispatch ? (
                                                        <Button
                                                            size="sm"
                                                            variant="primary"
                                                            isDisabled={isBusy}
                                                            onPress={() =>
                                                                handleStatusTransition(
                                                                    item.id,
                                                                    'OUT_FOR_DELIVERY',
                                                                )
                                                            }
                                                            className="bg-accent text-accent-foreground hover:bg-accent-hover"
                                                        >
                                                            Dispatch Out for Delivery
                                                        </Button>
                                                    ) : null}
                                                    {canComplete ? (
                                                        <Button
                                                            size="sm"
                                                            variant="primary"
                                                            isDisabled={isBusy}
                                                            onPress={() =>
                                                                handleStatusTransition(
                                                                    item.id,
                                                                    'DELIVERED',
                                                                )
                                                            }
                                                            className="bg-success text-white hover:opacity-90"
                                                        >
                                                            Mark Delivered
                                                        </Button>
                                                    ) : null}
                                                </div>
                                            </div>
                                        ) : null}
                                    </article>
                                );
                            })}

                            {totalPages > 1 ? (
                                <div className="flex items-center justify-between pt-2 text-xs">
                                    <span className="text-muted">
                                        Page {meta.page} of {totalPages}
                                    </span>
                                    <div className="flex gap-2">
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            isDisabled={page <= 1}
                                            onPress={() =>
                                                setPage((p) =>
                                                    Math.max(1, p - 1),
                                                )
                                            }
                                        >
                                            Previous
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            isDisabled={page >= totalPages}
                                            onPress={() =>
                                                setPage((p) =>
                                                    Math.min(totalPages, p + 1),
                                                )
                                            }
                                        >
                                            Next
                                        </Button>
                                    </div>
                                </div>
                            ) : null}
                        </div>
                    )}
                </div>

                {/* Partner Registry */}
                <div className="lg:col-span-4 space-y-4">
                    <Card
                        variant="default"
                        className="border border-border bg-surface"
                    >
                        <Card.Header className="px-5 pt-4 pb-2 border-b border-border/60">
                            <Card.Title className="font-display text-base font-bold text-foreground flex items-center gap-2">
                                <Users className="size-4 text-accent" />
                                <span>Delivery Partners</span>
                            </Card.Title>
                            <Card.Description className="text-xs text-muted">
                                Optional courier/logistics partners assignable to packed orders.
                            </Card.Description>
                        </Card.Header>
                        <Card.Content className="px-5 py-4 space-y-4 text-xs">
                            <form
                                onSubmit={handleCreatePartner}
                                className="space-y-2.5 rounded border border-border/60 bg-surface-secondary/30 p-3"
                            >
                                <p className="font-semibold text-foreground flex items-center gap-1">
                                    <Plus className="size-3.5 text-accent" />
                                    <span>Register New Partner</span>
                                </p>
                                <input
                                    type="text"
                                    placeholder="Partner / Courier Name"
                                    disabled={isCreatingPartner}
                                    value={partnerName}
                                    onChange={(e) =>
                                        setPartnerName(e.target.value)
                                    }
                                    className="w-full rounded border border-border bg-background px-2.5 py-1.5 text-foreground focus:border-accent focus:outline-none"
                                />
                                <input
                                    type="text"
                                    placeholder="Dispatch Phone or Contact"
                                    disabled={isCreatingPartner}
                                    value={partnerContact}
                                    onChange={(e) =>
                                        setPartnerContact(e.target.value)
                                    }
                                    className="w-full rounded border border-border bg-background px-2.5 py-1.5 text-foreground focus:border-accent focus:outline-none"
                                />
                                <Button
                                    type="submit"
                                    size="sm"
                                    variant="primary"
                                    isDisabled={isCreatingPartner}
                                    className="w-full bg-accent text-accent-foreground hover:bg-accent-hover font-semibold"
                                >
                                    {isCreatingPartner
                                        ? 'Adding...'
                                        : 'Add Partner'}
                                </Button>
                            </form>

                            <div className="space-y-2">
                                {(partners ?? []).length === 0 ? (
                                    <p className="text-muted">
                                        No delivery partners registered yet.
                                    </p>
                                ) : (
                                    (partners ?? []).map((p) => (
                                        <div
                                            key={p.id}
                                            className="rounded border border-border/60 bg-background p-2.5 flex items-center justify-between gap-2"
                                        >
                                            <div>
                                                <p className="font-semibold text-foreground">
                                                    {p.name}
                                                </p>
                                                <p className="text-muted font-mono">
                                                    {p.contact}
                                                </p>
                                            </div>
                                            <StatusBadge
                                                status={
                                                    p.active
                                                        ? 'ACTIVE'
                                                        : 'SUSPENDED'
                                                }
                                            />
                                        </div>
                                    ))
                                )}
                            </div>
                        </Card.Content>
                    </Card>
                </div>
            </div>
        </div>
    );
}
