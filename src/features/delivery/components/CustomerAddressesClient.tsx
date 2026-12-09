'use client';

import { useCallback, useState, type FormEvent } from 'react';
import { Button, Card } from '@heroui/react';
import { MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import {
    EmptyState,
    ForbiddenState,
    LoadingSkeleton,
    RetryableError,
} from '@/components/common/feedback';
import { useBffQuery } from '@/hooks/useBffQuery';
import {
    createDeliveryAddress,
    getDeliveryAddresses,
    validateAddressInput,
    type CreateAddressPayload,
    type DeliveryAddress,
} from '@/features/cart-checkout';
import {
    deleteDeliveryAddress,
    updateDeliveryAddress,
} from '@/features/delivery/api';

const EMPTY_FORM: CreateAddressPayload = {
    recipient: '',
    phone: '',
    line1: '',
    line2: '',
    city: '',
    district: '',
    postalCode: '',
};

export function CustomerAddressesClient() {
    const fetcher = useCallback(
        (signal: AbortSignal) => getDeliveryAddresses(signal),
        [],
    );
    const {
        data: addresses,
        isLoading,
        error,
        errorStatus,
        refetch,
    } = useBffQuery(fetcher);

    const [editingId, setEditingId] = useState<string | null>(null);
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState<CreateAddressPayload>(EMPTY_FORM);
    const [isBusy, setIsBusy] = useState(false);

    const list = addresses ?? [];

    const openNewForm = () => {
        setEditingId(null);
        setForm(EMPTY_FORM);
        setShowForm(true);
    };

    const openEditForm = (addr: DeliveryAddress) => {
        setEditingId(addr.id);
        setForm({
            recipient: addr.recipient,
            phone: addr.phone,
            line1: addr.line1,
            line2: addr.line2 ?? '',
            city: addr.city,
            district: addr.district,
            postalCode: addr.postalCode,
        });
        setShowForm(true);
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const payload: CreateAddressPayload = {
            recipient: form.recipient.trim(),
            phone: form.phone.trim(),
            line1: form.line1.trim(),
            ...(form.line2?.trim() ? { line2: form.line2.trim() } : {}),
            city: form.city.trim(),
            district: form.district.trim(),
            postalCode: form.postalCode.trim(),
        };

        const validationError = validateAddressInput(payload);
        if (validationError) {
            toast.error(validationError);
            return;
        }

        setIsBusy(true);
        try {
            if (editingId) {
                await updateDeliveryAddress(editingId, payload);
                toast.success(
                    'Saved address updated. Existing paid orders retain their snapshot.',
                );
            } else {
                await createDeliveryAddress(payload);
                toast.success('Delivery address saved.');
            }
            setShowForm(false);
            setEditingId(null);
            setForm(EMPTY_FORM);
            refetch();
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : 'Unable to save delivery address.',
            );
        } finally {
            setIsBusy(false);
        }
    };

    const handleDelete = async (addressId: string) => {
        setIsBusy(true);
        try {
            await deleteDeliveryAddress(addressId);
            toast.success('Delivery address removed.');
            refetch();
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : 'Unable to delete address.',
            );
        } finally {
            setIsBusy(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-2 border-b border-border/60">
                <div>
                    <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
                        Saved Delivery Addresses
                    </h1>
                    <p className="text-sm text-muted">
                        Manage shipping destinations for checkout. Editing an address does not mutate existing paid orders.
                    </p>
                </div>
                {!showForm ? (
                    <Button
                        size="sm"
                        variant="primary"
                        onPress={openNewForm}
                        className="bg-accent text-accent-foreground hover:bg-accent-hover gap-1.5 font-semibold"
                    >
                        <Plus className="size-3.5" />
                        <span>Add New Address</span>
                    </Button>
                ) : null}
            </div>

            {showForm ? (
                <Card variant="default" className="border border-border bg-surface">
                    <Card.Header className="px-6 pt-5 pb-2 border-b border-border/60">
                        <Card.Title className="font-display text-base font-bold text-foreground">
                            {editingId
                                ? 'Edit Delivery Address'
                                : 'Add Delivery Address'}
                        </Card.Title>
                    </Card.Header>
                    <Card.Content className="px-6 py-5">
                        <form
                            onSubmit={handleSubmit}
                            className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs"
                        >
                            <div className="space-y-1">
                                <label className="font-semibold text-foreground">
                                    Recipient Name *
                                </label>
                                <input
                                    type="text"
                                    value={form.recipient}
                                    disabled={isBusy}
                                    onChange={(e) =>
                                        setForm((p) => ({
                                            ...p,
                                            recipient: e.target.value,
                                        }))
                                    }
                                    className="w-full rounded border border-border bg-background px-3 py-2 text-foreground focus:border-accent focus:outline-none"
                                />
                            </div>
                            <div className="space-y-1">
                                <label className="font-semibold text-foreground">
                                    Phone Number *
                                </label>
                                <input
                                    type="tel"
                                    value={form.phone}
                                    disabled={isBusy}
                                    onChange={(e) =>
                                        setForm((p) => ({
                                            ...p,
                                            phone: e.target.value,
                                        }))
                                    }
                                    className="w-full rounded border border-border bg-background px-3 py-2 text-foreground focus:border-accent focus:outline-none"
                                />
                            </div>
                            <div className="space-y-1 sm:col-span-2">
                                <label className="font-semibold text-foreground">
                                    Street / Holding Address Line 1 *
                                </label>
                                <input
                                    type="text"
                                    value={form.line1}
                                    disabled={isBusy}
                                    onChange={(e) =>
                                        setForm((p) => ({
                                            ...p,
                                            line1: e.target.value,
                                        }))
                                    }
                                    className="w-full rounded border border-border bg-background px-3 py-2 text-foreground focus:border-accent focus:outline-none"
                                />
                            </div>
                            <div className="space-y-1 sm:col-span-2">
                                <label className="font-semibold text-muted">
                                    Address Line 2 (Optional)
                                </label>
                                <input
                                    type="text"
                                    value={form.line2 ?? ''}
                                    disabled={isBusy}
                                    onChange={(e) =>
                                        setForm((p) => ({
                                            ...p,
                                            line2: e.target.value,
                                        }))
                                    }
                                    className="w-full rounded border border-border bg-background px-3 py-2 text-foreground focus:border-accent focus:outline-none"
                                />
                            </div>
                            <div className="space-y-1">
                                <label className="font-semibold text-foreground">
                                    City / Upazila *
                                </label>
                                <input
                                    type="text"
                                    value={form.city}
                                    disabled={isBusy}
                                    onChange={(e) =>
                                        setForm((p) => ({
                                            ...p,
                                            city: e.target.value,
                                        }))
                                    }
                                    className="w-full rounded border border-border bg-background px-3 py-2 text-foreground focus:border-accent focus:outline-none"
                                />
                            </div>
                            <div className="space-y-1">
                                <label className="font-semibold text-foreground">
                                    District *
                                </label>
                                <input
                                    type="text"
                                    value={form.district}
                                    disabled={isBusy}
                                    onChange={(e) =>
                                        setForm((p) => ({
                                            ...p,
                                            district: e.target.value,
                                        }))
                                    }
                                    className="w-full rounded border border-border bg-background px-3 py-2 text-foreground focus:border-accent focus:outline-none"
                                />
                            </div>
                            <div className="space-y-1">
                                <label className="font-semibold text-foreground">
                                    Postal Code *
                                </label>
                                <input
                                    type="text"
                                    value={form.postalCode}
                                    disabled={isBusy}
                                    onChange={(e) =>
                                        setForm((p) => ({
                                            ...p,
                                            postalCode: e.target.value,
                                        }))
                                    }
                                    className="w-full rounded border border-border bg-background px-3 py-2 text-foreground focus:border-accent focus:outline-none"
                                />
                            </div>

                            <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    isDisabled={isBusy}
                                    onPress={() => {
                                        setShowForm(false);
                                        setEditingId(null);
                                    }}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="submit"
                                    size="sm"
                                    variant="primary"
                                    isDisabled={isBusy}
                                    className="bg-accent text-accent-foreground hover:bg-accent-hover font-semibold"
                                >
                                    {isBusy
                                        ? 'Saving...'
                                        : editingId
                                          ? 'Save Changes'
                                          : 'Save Address'}
                                </Button>
                            </div>
                        </form>
                    </Card.Content>
                </Card>
            ) : null}

            {isLoading ? (
                <LoadingSkeleton
                    variant="cards"
                    count={3}
                    label="Loading saved addresses"
                />
            ) : errorStatus === 403 ? (
                <ForbiddenState
                    title="Address book restricted"
                    description="Only customer accounts can manage delivery addresses."
                    backHref="/dashboard"
                    backLabel="Return to Dashboard"
                />
            ) : error ? (
                <RetryableError
                    title="Unable to load saved addresses"
                    message={error}
                    onRetry={refetch}
                />
            ) : list.length === 0 ? (
                <EmptyState
                    title="No saved addresses yet"
                    description="Add a delivery destination now to speed up checkout."
                    icon={<MapPin className="size-6 text-accent" />}
                    action={
                        <Button
                            size="sm"
                            variant="primary"
                            onPress={openNewForm}
                            className="bg-accent text-accent-foreground hover:bg-accent-hover"
                        >
                            Add Address
                        </Button>
                    }
                />
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {list.map((addr) => (
                        <Card
                            key={addr.id}
                            variant="default"
                            className="border border-border bg-surface"
                        >
                            <Card.Content className="p-5 flex flex-col justify-between gap-4 text-xs">
                                <div className="space-y-1.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="font-display text-sm font-bold text-foreground">
                                            {addr.recipient}
                                        </span>
                                        <span className="font-mono text-muted">
                                            {addr.phone}
                                        </span>
                                    </div>
                                    <p className="text-muted leading-relaxed">
                                        {addr.line1}
                                        {addr.line2 ? `, ${addr.line2}` : ''}
                                        <br />
                                        {addr.city}, {addr.district}{' '}
                                        {addr.postalCode}
                                    </p>
                                </div>

                                <div className="flex justify-end gap-2 pt-2 border-t border-border/60">
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        isDisabled={isBusy}
                                        onPress={() => openEditForm(addr)}
                                        className="gap-1"
                                    >
                                        <Pencil className="size-3" />
                                        <span>Edit</span>
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        isDisabled={isBusy}
                                        onPress={() => handleDelete(addr.id)}
                                        className="text-danger border-danger/30 hover:bg-danger/10 gap-1"
                                    >
                                        <Trash2 className="size-3" />
                                        <span>Delete</span>
                                    </Button>
                                </div>
                            </Card.Content>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}
