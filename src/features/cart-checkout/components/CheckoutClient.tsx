'use client';

import { useCallback, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button, Card } from '@heroui/react';
import {
    AlertTriangle,
    ArrowLeft,
    ArrowRight,
    MapPin,
    Plus,
    RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
    EmptyState,
    ForbiddenState,
    LoadingSkeleton,
    RetryableError,
    StatusBadge,
} from '@/components/common/feedback';
import { useBffQuery } from '@/hooks/useBffQuery';
import { BffError } from '@/lib/api/bff-client';
import { formatBdtMinor } from '@/lib/api/contracts';
import {
    createCheckoutQuote,
    createCheckoutSession,
    createDeliveryAddress,
    getCart,
    getDeliveryAddresses,
} from '@/features/cart-checkout/api';
import {
    createIdempotencyKey,
    validateAddressInput,
} from '@/features/cart-checkout/schemas';
import type { CheckoutQuote } from '@/features/cart-checkout/types';

export function CheckoutClient() {
    const router = useRouter();
    const fetchCart = useCallback((signal: AbortSignal) => getCart(signal), []);
    const fetchAddresses = useCallback(
        (signal: AbortSignal) => getDeliveryAddresses(signal),
        [],
    );

    const cartQuery = useBffQuery(fetchCart);
    const addressesQuery = useBffQuery(fetchAddresses);

    const [selectedAddressId, setSelectedAddressId] = useState<string>('');
    const [quote, setQuote] = useState<CheckoutQuote | null>(null);
    const [isQuoting, setIsQuoting] = useState(false);
    const [isCreatingSession, setIsCreatingSession] = useState(false);
    const [conflictMessage, setConflictMessage] = useState<string | null>(null);

    // Inline add address state
    const [showAddressForm, setShowAddressForm] = useState(false);
    const [recipient, setRecipient] = useState('');
    const [phone, setPhone] = useState('');
    const [line1, setLine1] = useState('');
    const [line2, setLine2] = useState('');
    const [city, setCity] = useState('');
    const [district, setDistrict] = useState('');
    const [postalCode, setPostalCode] = useState('');
    const [isSavingAddress, setIsSavingAddress] = useState(false);

    // Keep idempotency key stable per active quote so retries don't double-reserve
    const checkoutIdempotencyRef = useRef<string | null>(null);

    const addresses = addressesQuery.data ?? [];
    const activeAddressId =
        selectedAddressId || addresses.find((a) => a.isDefault)?.id || addresses[0]?.id || '';

    const handleRequestQuote = async (addressId: string) => {
        if (!addressId) {
            toast.error('Please select or add a delivery address.');
            return;
        }
        setConflictMessage(null);
        setIsQuoting(true);
        try {
            const nextQuote = await createCheckoutQuote(addressId);
            setQuote(nextQuote);
            checkoutIdempotencyRef.current = createIdempotencyKey();
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : 'Unable to calculate authoritative checkout quote.',
            );
        } finally {
            setIsQuoting(false);
        }
    };

    const handleSaveAddress = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const payload = {
            recipient: recipient.trim(),
            phone: phone.trim(),
            line1: line1.trim(),
            line2: line2.trim() || undefined,
            city: city.trim(),
            district: district.trim(),
            postalCode: postalCode.trim(),
        };
        const validationError = validateAddressInput(payload);
        if (validationError) {
            toast.error(validationError);
            return;
        }

        setIsSavingAddress(true);
        try {
            const created = await createDeliveryAddress(payload);
            toast.success('Delivery address saved.');
            setSelectedAddressId(created.id);
            setShowAddressForm(false);
            setRecipient('');
            setPhone('');
            setLine1('');
            setLine2('');
            setCity('');
            setDistrict('');
            setPostalCode('');
            addressesQuery.refetch();
            await handleRequestQuote(created.id);
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : 'Could not save delivery address.',
            );
        } finally {
            setIsSavingAddress(false);
        }
    };

    const handleStartCheckoutSession = async () => {
        if (!quote || !activeAddressId) return;
        setConflictMessage(null);
        setIsCreatingSession(true);

        const idemKey =
            checkoutIdempotencyRef.current ?? createIdempotencyKey();
        checkoutIdempotencyRef.current = idemKey;

        try {
            const session = await createCheckoutSession(
                { addressId: activeAddressId, quoteId: quote.quoteId },
                idemKey,
            );
            router.push(`/dashboard/buyer/checkout/${session.checkoutId}`);
        } catch (err) {
            if (err instanceof BffError && err.status === 409) {
                setConflictMessage(
                    `${err.message} Please refresh your quote to confirm current stock and prices.`,
                );
                checkoutIdempotencyRef.current = null;
                setQuote(null);
            } else {
                toast.error(
                    err instanceof Error
                        ? err.message
                        : 'Could not create checkout reservation.',
                );
            }
        } finally {
            setIsCreatingSession(false);
        }
    };

    if (cartQuery.isLoading || addressesQuery.isLoading) {
        return <LoadingSkeleton variant="detail" label="Loading checkout" />;
    }

    if (cartQuery.errorStatus === 403) {
        return (
            <ForbiddenState
                title="Checkout restricted"
                description="Only customer accounts can initiate marketplace checkout."
                backHref="/dashboard"
                backLabel="Return to Dashboard"
            />
        );
    }

    if (cartQuery.error) {
        return (
            <RetryableError
                title="Unable to load checkout"
                message={cartQuery.error}
                onRetry={() => {
                    cartQuery.refetch();
                    addressesQuery.refetch();
                }}
            />
        );
    }

    if (!cartQuery.data || cartQuery.data.groups.length === 0) {
        return (
            <EmptyState
                title="No items in cart to check out"
                description="Add available harvests or pre-order listings to your cart first."
                action={
                    <Link
                        href="/marketplace"
                        className="inline-flex items-center rounded bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground hover:bg-accent-hover"
                    >
                        Browse Marketplace
                    </Link>
                }
            />
        );
    }

    return (
        <div className="space-y-6">
            <div>
                <Link
                    href="/dashboard/buyer/cart"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-foreground mb-2"
                >
                    <ArrowLeft className="size-3.5" />
                    <span>Back to Cart</span>
                </Link>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
                    Checkout & Delivery Quote
                </h1>
                <p className="text-sm text-muted">
                    Select a delivery address to receive an authoritative server quote before reserving stock for 15 minutes.
                </p>
            </div>

            {conflictMessage ? (
                <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-lg border border-warning/40 bg-warning/10 p-4 text-xs text-foreground"
                >
                    <AlertTriangle className="size-4 shrink-0 text-warning mt-0.5" />
                    <span>{conflictMessage}</span>
                </div>
            ) : null}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Address Selector */}
                <div className="lg:col-span-7 space-y-5">
                    <Card variant="default" className="border border-border bg-surface">
                        <Card.Header className="px-6 pt-5 pb-3 border-b border-border/60 flex items-center justify-between">
                            <Card.Title className="font-display text-base font-bold text-foreground flex items-center gap-2">
                                <MapPin className="size-4 text-accent" />
                                <span>Delivery Address</span>
                            </Card.Title>
                            <Button
                                size="sm"
                                variant="outline"
                                onPress={() => setShowAddressForm((prev) => !prev)}
                                className="gap-1"
                            >
                                <Plus className="size-3.5" />
                                <span>{showAddressForm ? 'Close' : 'Add Address'}</span>
                            </Button>
                        </Card.Header>

                        <Card.Content className="px-6 py-4 space-y-4">
                            {showAddressForm ? (
                                <form
                                    onSubmit={handleSaveAddress}
                                    className="rounded-md border border-border bg-surface-secondary/30 p-4 space-y-3 text-xs"
                                >
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <input
                                            type="text"
                                            required
                                            placeholder="Recipient Name *"
                                            value={recipient}
                                            onChange={(e) =>
                                                setRecipient(e.target.value)
                                            }
                                            className="rounded border border-border bg-background px-3 py-2 text-sm text-foreground"
                                        />
                                        <input
                                            type="tel"
                                            required
                                            placeholder="Phone (+880...) *"
                                            value={phone}
                                            onChange={(e) => setPhone(e.target.value)}
                                            className="rounded border border-border bg-background px-3 py-2 text-sm text-foreground"
                                        />
                                    </div>
                                    <input
                                        type="text"
                                        required
                                        placeholder="Address Line 1 *"
                                        value={line1}
                                        onChange={(e) => setLine1(e.target.value)}
                                        className="w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground"
                                    />
                                    <input
                                        type="text"
                                        placeholder="Address Line 2 (optional)"
                                        value={line2}
                                        onChange={(e) => setLine2(e.target.value)}
                                        className="w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground"
                                    />
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                        <input
                                            type="text"
                                            required
                                            placeholder="City / Upazila *"
                                            value={city}
                                            onChange={(e) => setCity(e.target.value)}
                                            className="rounded border border-border bg-background px-3 py-2 text-sm text-foreground"
                                        />
                                        <input
                                            type="text"
                                            required
                                            placeholder="District *"
                                            value={district}
                                            onChange={(e) =>
                                                setDistrict(e.target.value)
                                            }
                                            className="rounded border border-border bg-background px-3 py-2 text-sm text-foreground"
                                        />
                                        <input
                                            type="text"
                                            required
                                            placeholder="Postal Code *"
                                            value={postalCode}
                                            onChange={(e) =>
                                                setPostalCode(e.target.value)
                                            }
                                            className="rounded border border-border bg-background px-3 py-2 text-sm text-foreground"
                                        />
                                    </div>
                                    <div className="flex justify-end">
                                        <Button
                                            type="submit"
                                            size="sm"
                                            variant="primary"
                                            isDisabled={isSavingAddress}
                                            className="bg-accent text-accent-foreground hover:bg-accent-hover"
                                        >
                                            {isSavingAddress
                                                ? 'Saving…'
                                                : 'Save & Select Address'}
                                        </Button>
                                    </div>
                                </form>
                            ) : null}

                            {addresses.length === 0 ? (
                                <p className="text-xs text-muted">
                                    No saved addresses yet. Add a delivery address above to calculate your checkout quote.
                                </p>
                            ) : (
                                <div className="space-y-2.5">
                                    {addresses.map((addr) => {
                                        const isSelected =
                                            activeAddressId === addr.id;
                                        return (
                                            <label
                                                key={addr.id}
                                                className={`flex items-start gap-3 rounded-md border p-3.5 text-xs cursor-pointer transition-colors ${
                                                    isSelected
                                                        ? 'border-accent bg-accent/10'
                                                        : 'border-border bg-background hover:border-accent/40'
                                                }`}
                                            >
                                                <input
                                                    type="radio"
                                                    name="delivery-address"
                                                    checked={isSelected}
                                                    onChange={() => {
                                                        setSelectedAddressId(
                                                            addr.id,
                                                        );
                                                        setQuote(null);
                                                    }}
                                                    className="mt-0.5 accent-accent"
                                                />
                                                <div className="space-y-0.5">
                                                    <div className="font-semibold text-foreground">
                                                        {addr.recipient} ·{' '}
                                                        <span className="font-normal text-muted">
                                                            {addr.phone}
                                                        </span>
                                                    </div>
                                                    <div className="text-muted">
                                                        {addr.line1}
                                                        {addr.line2
                                                            ? `, ${addr.line2}`
                                                            : ''}
                                                        , {addr.city}, {addr.district}{' '}
                                                        {addr.postalCode}
                                                    </div>
                                                </div>
                                            </label>
                                        );
                                    })}
                                </div>
                            )}

                            <div className="flex justify-end pt-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    isDisabled={!activeAddressId || isQuoting}
                                    onPress={() =>
                                        handleRequestQuote(activeAddressId)
                                    }
                                    className="gap-1.5"
                                >
                                    <RefreshCw
                                        className={`size-3.5 ${isQuoting ? 'animate-spin' : ''}`}
                                    />
                                    <span>
                                        {isQuoting
                                            ? 'Calculating Quote…'
                                            : quote
                                              ? 'Refresh Quote'
                                              : 'Get Authoritative Quote'}
                                    </span>
                                </Button>
                            </div>
                        </Card.Content>
                    </Card>

                    {/* Farmer Order Breakdown */}
                    {quote ? (
                        <Card
                            variant="default"
                            className="border border-border bg-surface"
                        >
                            <Card.Header className="px-6 pt-5 pb-2 border-b border-border/60">
                                <Card.Title className="font-display text-base font-bold text-foreground">
                                    Farmer Order Breakdown ({quote.groups.length})
                                </Card.Title>
                            </Card.Header>
                            <Card.Content className="px-6 py-4 space-y-4 text-xs">
                                {quote.groups.map((grp) => (
                                    <div
                                        key={grp.farmerId}
                                        className="rounded border border-border/70 bg-surface-secondary/30 p-3.5 space-y-2"
                                    >
                                        <div className="flex items-center justify-between font-semibold text-foreground">
                                            <span>{grp.farmerName}</span>
                                            <span>
                                                Product:{' '}
                                                {formatBdtMinor(
                                                    grp.productSubtotal
                                                        .amountMinor,
                                                )}{' '}
                                                + Delivery:{' '}
                                                {formatBdtMinor(
                                                    grp.deliveryFee.amountMinor,
                                                )}
                                            </span>
                                        </div>
                                        {grp.items.map((item) => (
                                            <div
                                                key={item.listingId}
                                                className="flex items-center justify-between text-muted"
                                            >
                                                <span className="flex items-center gap-2">
                                                    <span>
                                                        {item.cropName} ×{' '}
                                                        {item.quantity} {item.unit}
                                                    </span>
                                                    <StatusBadge
                                                        status={item.listingType}
                                                    />
                                                </span>
                                                <span className="font-mono text-foreground">
                                                    {formatBdtMinor(
                                                        item.lineTotal
                                                            .amountMinor,
                                                    )}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                ))}
                            </Card.Content>
                        </Card>
                    ) : null}
                </div>

                {/* Quote Totals & Reserve Action */}
                <div className="lg:col-span-5">
                    <Card
                        variant="default"
                        className="border border-border bg-surface sticky top-6"
                    >
                        <Card.Header className="px-6 pt-6 pb-2">
                            <Card.Title className="font-display text-lg font-bold text-foreground">
                                Order Totals (Server Quote)
                            </Card.Title>
                        </Card.Header>
                        <Card.Content className="px-6 py-4 space-y-3 text-xs">
                            {quote ? (
                                <>
                                    <div className="flex justify-between text-muted">
                                        <span>Products Subtotal</span>
                                        <span className="font-mono font-semibold text-foreground">
                                            {formatBdtMinor(
                                                quote.productSubtotal.amountMinor,
                                            )}
                                        </span>
                                    </div>
                                    <div className="flex justify-between text-muted">
                                        <span>Delivery Charge</span>
                                        <span className="font-mono font-semibold text-foreground">
                                            {formatBdtMinor(
                                                quote.deliveryFee.amountMinor,
                                            )}
                                        </span>
                                    </div>
                                    <div className="flex justify-between pt-3 border-t border-border text-sm font-bold">
                                        <span>Final Payable Amount</span>
                                        <span className="font-mono text-base text-accent">
                                            {formatBdtMinor(
                                                quote.finalTotal.amountMinor,
                                            )}
                                        </span>
                                    </div>
                                    <p className="text-[11px] text-muted pt-1">
                                        Clicking below creates a 15-minute inventory hold and opens the simulated payment step.
                                    </p>
                                </>
                            ) : (
                                <p className="text-muted">
                                    Select a delivery address and click{' '}
                                    <strong className="text-foreground">
                                        Get Authoritative Quote
                                    </strong>{' '}
                                    to compute delivery charges and final BDT amount.
                                </p>
                            )}
                        </Card.Content>
                        <Card.Footer className="px-6 pb-6 pt-0">
                            <Button
                                variant="primary"
                                size="md"
                                isDisabled={!quote || isCreatingSession}
                                onPress={handleStartCheckoutSession}
                                className="w-full bg-accent text-accent-foreground hover:bg-accent-hover font-semibold gap-2"
                            >
                                <span>
                                    {isCreatingSession
                                        ? 'Reserving Stock…'
                                        : 'Reserve Stock & Proceed to Payment'}
                                </span>
                                <ArrowRight className="size-4" />
                            </Button>
                        </Card.Footer>
                    </Card>
                </div>
            </div>
        </div>
    );
}
