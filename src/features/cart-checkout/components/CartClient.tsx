'use client';

import { useCallback, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Button, Card } from '@heroui/react';
import {
    AlertTriangle,
    ArrowRight,
    Calendar,
    Minus,
    Plus,
    ShoppingBag,
    Sprout,
    Trash2,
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
import { formatBdtMinor } from '@/lib/api/contracts';
import {
    getCart,
    removeCartItem,
    upsertCartItem,
} from '@/features/cart-checkout/api';

export function CartClient() {
    const [busyListingId, setBusyListingId] = useState<string | null>(null);

    const fetcher = useCallback((signal: AbortSignal) => getCart(signal), []);
    const { data: cart, isLoading, error, errorStatus, refetch, setData } =
        useBffQuery(fetcher);

    const handleQuantityChange = async (listingId: string, nextQty: number) => {
        if (nextQty <= 0) return;
        setBusyListingId(listingId);
        try {
            const updated = await upsertCartItem(listingId, String(nextQty));
            setData(updated);
            toast.success('Cart quantity updated.');
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : 'Could not update item quantity.',
            );
            refetch();
        } finally {
            setBusyListingId(null);
        }
    };

    const handleRemove = async (listingId: string) => {
        setBusyListingId(listingId);
        try {
            const updated = await removeCartItem(listingId);
            setData(updated);
            toast.success('Item removed from cart.');
        } catch (err) {
            toast.error(
                err instanceof Error ? err.message : 'Could not remove item.',
            );
        } finally {
            setBusyListingId(null);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border/60">
                <div>
                    <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
                        Shopping Cart
                    </h1>
                    <p className="text-sm text-muted">
                        Items are grouped by farmer. Authoritative unit prices and availability are validated server-side.
                    </p>
                </div>

                <Link
                    href="/marketplace"
                    className="inline-flex items-center gap-1.5 rounded border border-border bg-surface px-3 py-2 text-xs font-semibold text-foreground hover:bg-surface-secondary transition-colors"
                >
                    <Sprout className="size-3.5 text-accent" />
                    <span>Browse Marketplace</span>
                </Link>
            </div>

            {isLoading ? (
                <LoadingSkeleton variant="detail" label="Loading shopping cart" />
            ) : errorStatus === 403 ? (
                <ForbiddenState
                    title="Customer cart restricted"
                    description="Shopping cart and checkout are available only to customer accounts."
                    backHref="/dashboard"
                    backLabel="Return to Dashboard"
                />
            ) : error ? (
                <RetryableError
                    title="Unable to load shopping cart"
                    message={error}
                    onRetry={refetch}
                />
            ) : !cart || ((cart.groups?.length ?? 0) === 0 && (cart.items?.length ?? 0) === 0) ? (
                <EmptyState
                    title="Your shopping cart is empty"
                    description="Explore verified harvests and upcoming pre-orders in the Farmora marketplace."
                    icon={<ShoppingBag className="size-6 text-accent" />}
                    action={
                        <Link
                            href="/marketplace"
                            className="inline-flex items-center gap-1.5 rounded bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground hover:bg-accent-hover transition-colors"
                        >
                            <span>Explore Marketplace</span>
                            <ArrowRight className="size-3.5" />
                        </Link>
                    }
                />
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* Farmer-Grouped Items */}
                    <div className="lg:col-span-8 space-y-4">
                        {cart.hasPriceChanges ? (
                            <div
                                role="alert"
                                className="flex items-start gap-2.5 rounded-lg border border-warning/40 bg-warning/10 p-3 text-xs text-foreground"
                            >
                                <AlertTriangle className="size-4 shrink-0 text-warning mt-0.5" />
                                <span>
                                    One or more listing prices changed since you added them. Review updated unit prices before checkout.
                                </span>
                            </div>
                        ) : null}

                        {(cart.groups ?? []).map((group) => (
                            <Card
                                key={group.farmerId}
                                variant="default"
                                className="border border-border bg-surface"
                            >
                                <Card.Header className="px-5 pt-4 pb-2 border-b border-border/60 flex items-center justify-between">
                                    <div>
                                        <Card.Title className="text-sm font-bold text-foreground">
                                            Producer: {group.farmerName}
                                        </Card.Title>
                                        {group.farmName ? (
                                            <Card.Description className="text-xs text-muted">
                                                {group.farmName}
                                            </Card.Description>
                                        ) : null}
                                    </div>
                                    <span className="font-mono text-xs font-bold text-foreground">
                                        Subtotal: {formatBdtMinor(group.subtotal.amountMinor)}
                                    </span>
                                </Card.Header>

                                <Card.Content className="px-5 py-3 divide-y divide-border/60">
                                    {group.items.map((item) => {
                                        const currentQty =
                                            Number.parseFloat(item.quantity) || 1;
                                        const availableQty =
                                            Number.parseFloat(
                                                item.availableQuantity.value,
                                            ) || 0;
                                        const isBusy =
                                            busyListingId === item.listingId;

                                        return (
                                            <div
                                                key={item.listingId}
                                                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                                            >
                                                <div className="flex items-start gap-3 min-w-0">
                                                    <div className="relative size-16 shrink-0 overflow-hidden rounded border border-border bg-surface-secondary">
                                                        {item.imageUrl ? (
                                                            <Image
                                                                src={item.imageUrl}
                                                                alt={item.cropName}
                                                                fill
                                                                sizes="64px"
                                                                className="object-cover"
                                                            />
                                                        ) : (
                                                            <div className="flex h-full w-full items-center justify-center text-muted">
                                                                <Sprout className="size-5" />
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="space-y-1 min-w-0">
                                                        <div className="flex flex-wrap items-center gap-1.5">
                                                            <Link
                                                                href={`/marketplace/${item.listingId}`}
                                                                className="font-display text-sm font-bold text-foreground hover:text-accent truncate"
                                                            >
                                                                {item.title ??
                                                                    item.cropName}
                                                            </Link>
                                                            <StatusBadge
                                                                status={item.listingType}
                                                            />
                                                            <StatusBadge
                                                                status={item.availability}
                                                            />
                                                        </div>

                                                        <p className="text-xs text-muted">
                                                            {formatBdtMinor(
                                                                item.unitPrice.amountMinor,
                                                            )}{' '}
                                                            / {item.unit} · Available:{' '}
                                                            {item.availableQuantity.value}{' '}
                                                            {item.availableQuantity.unit}
                                                        </p>

                                                        {item.expectedHarvestDate ? (
                                                            <p className="inline-flex items-center gap-1 text-[11px] text-muted">
                                                                <Calendar className="size-3 text-accent" />
                                                                Expected Harvest:{' '}
                                                                {item.expectedHarvestDate}
                                                            </p>
                                                        ) : null}

                                                        {item.priceChanged &&
                                                        item.previousUnitPrice ? (
                                                            <p className="text-[11px] text-warning font-medium">
                                                                Price updated from{' '}
                                                                {formatBdtMinor(
                                                                    item.previousUnitPrice
                                                                        .amountMinor,
                                                                )}
                                                            </p>
                                                        ) : null}
                                                    </div>
                                                </div>

                                                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                                                    <div className="flex items-center gap-1">
                                                        <button
                                                            type="button"
                                                            disabled={
                                                                isBusy ||
                                                                currentQty <= 1
                                                            }
                                                            onClick={() =>
                                                                handleQuantityChange(
                                                                    item.listingId,
                                                                    Math.max(
                                                                        1,
                                                                        currentQty - 1,
                                                                    ),
                                                                )
                                                            }
                                                            aria-label="Decrease quantity"
                                                            className="size-8 flex items-center justify-center rounded border border-border bg-background disabled:opacity-40"
                                                        >
                                                            <Minus className="size-3" />
                                                        </button>
                                                        <span className="w-12 text-center font-mono text-xs font-bold">
                                                            {item.quantity}
                                                        </span>
                                                        <button
                                                            type="button"
                                                            disabled={
                                                                isBusy ||
                                                                currentQty + 1 >
                                                                    availableQty
                                                            }
                                                            onClick={() =>
                                                                handleQuantityChange(
                                                                    item.listingId,
                                                                    currentQty + 1,
                                                                )
                                                            }
                                                            aria-label="Increase quantity"
                                                            className="size-8 flex items-center justify-center rounded border border-border bg-background disabled:opacity-40"
                                                        >
                                                            <Plus className="size-3" />
                                                        </button>
                                                    </div>

                                                    <div className="text-right min-w-[5rem]">
                                                        <p className="font-mono text-sm font-bold text-foreground">
                                                            {formatBdtMinor(
                                                                item.lineTotal.amountMinor,
                                                            )}
                                                        </p>
                                                    </div>

                                                    <button
                                                        type="button"
                                                        disabled={isBusy}
                                                        onClick={() =>
                                                            handleRemove(item.listingId)
                                                        }
                                                        aria-label={`Remove ${item.cropName} from cart`}
                                                        className="rounded p-1.5 text-muted hover:text-danger disabled:opacity-40"
                                                    >
                                                        <Trash2 className="size-4" />
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </Card.Content>
                            </Card>
                        ))}
                    </div>

                    {/* Cart Summary */}
                    <div className="lg:col-span-4">
                        <Card
                            variant="default"
                            className="border border-border bg-surface sticky top-6"
                        >
                            <Card.Header className="px-6 pt-6 pb-2">
                                <Card.Title className="font-display text-lg font-bold text-foreground">
                                    Cart Summary
                                </Card.Title>
                            </Card.Header>
                            <Card.Content className="px-6 py-4 space-y-4 text-xs">
                                <div className="flex justify-between text-muted">
                                    <span>Producer Orders</span>
                                    <span className="font-semibold text-foreground">
                                        {cart.groups.length} separate farmer order(s)
                                    </span>
                                </div>
                                <div className="flex justify-between text-muted">
                                    <span>Items Count</span>
                                    <span className="font-semibold text-foreground">
                                        {cart.itemCount}
                                    </span>
                                </div>
                                <div className="flex justify-between pt-3 border-t border-border text-sm font-bold">
                                    <span>Product Subtotal</span>
                                    <span className="font-mono text-accent">
                                        {formatBdtMinor(cart.subtotal.amountMinor)}
                                    </span>
                                </div>
                                <p className="text-[11px] text-muted leading-relaxed">
                                    Delivery fee and final BDT total are computed authoritatively once you select a delivery address at checkout.
                                </p>
                                {cart.hasUnavailableItems ? (
                                    <div
                                        role="alert"
                                        className="rounded border border-danger/30 bg-danger/10 p-2.5 text-xs text-danger"
                                    >
                                        Remove out-of-stock or unavailable items before proceeding to checkout.
                                    </div>
                                ) : null}
                            </Card.Content>
                            <Card.Footer className="px-6 pb-6 pt-0">
                                {cart.hasUnavailableItems ? (
                                    <Button
                                        isDisabled
                                        className="w-full font-semibold"
                                    >
                                        Proceed to Checkout
                                    </Button>
                                ) : (
                                    <Link
                                        href="/dashboard/buyer/checkout"
                                        className="inline-flex w-full items-center justify-center gap-2 rounded bg-accent px-4 py-2.5 text-xs font-semibold text-accent-foreground hover:bg-accent-hover transition-colors"
                                    >
                                        <span>Proceed to Checkout</span>
                                        <ArrowRight className="size-3.5" />
                                    </Link>
                                )}
                            </Card.Footer>
                        </Card>
                    </div>
                </div>
            )}
        </div>
    );
}
