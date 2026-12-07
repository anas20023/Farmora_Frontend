'use client';

import { useCallback, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button, Card } from '@heroui/react';
import {
    ArrowLeft,
    Calendar,
    MapPin,
    Minus,
    Plus,
    ShieldCheck,
    ShoppingBag,
    Sprout,
    Star,
    Tractor,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
    EmptyState,
    LoadingSkeleton,
    RetryableError,
    StatusBadge,
} from '@/components/common/feedback';
import { useBffQuery } from '@/hooks/useBffQuery';
import { BffError } from '@/lib/api/bff-client';
import { formatBdtMinor } from '@/lib/api/contracts';
import { upsertCartItem } from '@/features/cart-checkout';
import { MOCK_PRODUCT_LISTINGS } from '@/lib/marketplace-data';
import type { ProductListing } from '@/types/marketplace';
import { getPublicMarketplaceListing } from '@/features/marketplace/api';
import type { PublicListingDetail } from '@/features/marketplace/types';

function mapStaticFallback(item: ProductListing): PublicListingDetail {
    return {
        id: item.id,
        title: item.title,
        cropName: item.cropType.name,
        botanicalName: item.cropType.botanicalName ?? null,
        category: item.cropCategory,
        variety: item.cropType.name,
        listingType: item.listingType === 'PRE_ORDER' ? 'PREORDER' : 'HARVESTED',
        availability:
            item.availableQuantity > 0 && item.listingStatus === 'ACTIVE'
                ? 'AVAILABLE'
                : 'OUT_OF_STOCK',
        unitPrice: {
            amountMinor: Math.round(item.pricePerUnit * 100),
            currency: 'BDT',
        },
        unit: item.unit.replace('/', ''),
        availableQuantity: {
            value: String(item.availableQuantity),
            unit: item.unit.replace('/', ''),
        },
        totalAllocated: {
            value: String(item.totalQuantity),
            unit: item.unit.replace('/', ''),
        },
        minOrderQuantity: item.minOrderQuantity,
        expectedHarvestDate: item.harvestDate,
        description: item.description,
        organicCertified: Boolean(item.organicCertified || item.farm.organicCertified),
        farm: {
            id: item.farm.id,
            name: item.farm.name,
            location: `${item.farm.location}, ${item.farm.district}`,
            soilType: item.farm.soilType ?? null,
            verified: item.farm.verified,
        },
        farmer: {
            id: item.farm.id,
            name: item.farm.ownerName,
            ratingAggregate: item.farm.rating,
            reviewsCount: item.farm.reviewsCount,
        },
        imageUrls: item.images.map((img) => img.url),
        publicCultivationEvents: item.cropCycle
            ? [
                  {
                      id: item.cropCycle.id,
                      stage: item.cropCycle.stage,
                      occurredAt: item.cropCycle.estimatedHarvestDate,
                      notes: `${item.cropCycle.stageName}${item.cropCycle.currentSoilMoisture ? ` · Soil Moisture: ${item.cropCycle.currentSoilMoisture}` : ''}`,
                  },
              ]
            : [],
        reviewsSummary: {
            averageRating: item.averageRating,
            totalReviews: item.totalReviews,
        },
        reviews: item.reviews.map((rev) => ({
            id: rev.id,
            authorName: rev.authorName,
            rating: rev.rating,
            comment: rev.comment,
            createdAt: rev.createdAt,
        })),
    };
}

interface PublicListingDetailClientProps {
    listingId: string;
}

export function PublicListingDetailClient({
    listingId,
}: PublicListingDetailClientProps) {
    const router = useRouter();
    const [selectedImageIdx, setSelectedImageIdx] = useState(0);
    const [quantity, setQuantity] = useState(1);
    const [isAddingToCart, setIsAddingToCart] = useState(false);

    const staticMatch = MOCK_PRODUCT_LISTINGS.find((l) => l.id === listingId);

    const fetcher = useCallback(
        async (signal: AbortSignal): Promise<PublicListingDetail> => {
            try {
                return await getPublicMarketplaceListing(listingId, signal);
            } catch (err) {
                // shortcut: static catalog fallback when backend API is unavailable for seeded demo listings; remove once backend marketplace API serves all listings
                if (staticMatch && !signal.aborted) {
                    return mapStaticFallback(staticMatch);
                }
                throw err;
            }
        },
        [listingId, staticMatch],
    );

    const { data: listing, isLoading, error, refetch } = useBffQuery(fetcher);

    if (isLoading) {
        return (
            <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
                <LoadingSkeleton variant="detail" label="Loading product details" />
            </div>
        );
    }

    if (error || !listing) {
        return (
            <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-4">
                <Link
                    href="/marketplace"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-foreground"
                >
                    <ArrowLeft className="size-3.5" />
                    <span>Back to Marketplace</span>
                </Link>
                <RetryableError
                    title="Listing unavailable"
                    message={
                        error ??
                        'This crop listing may be unpublished, suspended, or does not exist.'
                    }
                    onRetry={refetch}
                />
            </div>
        );
    }

    const availableNum = Number.parseFloat(listing.availableQuantity.value) || 0;
    const isUnavailable =
        listing.availability !== 'AVAILABLE' || availableNum <= 0;
    const minOrder = listing.minOrderQuantity ?? 1;
    const effectiveQty = Math.min(
        Math.max(quantity, minOrder),
        Math.max(minOrder, availableNum),
    );
    const step = minOrder >= 50 ? 10 : 1;
    const activeImage =
        listing.imageUrls[selectedImageIdx] ?? listing.imageUrls[0];

    const handleAddToCart = async () => {
        if (isUnavailable || isAddingToCart) return;
        setIsAddingToCart(true);
        try {
            await upsertCartItem(listing.id, String(effectiveQty));
            toast.success(
                `Added ${effectiveQty} ${listing.unit} of ${listing.title} to your Buyer Cart.`,
            );
        } catch (err) {
            if (err instanceof BffError) {
                if (err.status === 401) {
                    toast.error('Please sign in as a buyer to add items to your cart.');
                    router.push(
                        `/login?callbackUrl=${encodeURIComponent(`/marketplace/${listingId}`)}`,
                    );
                    return;
                }
                if (err.status === 403) {
                    toast.error('Only buyer accounts can add listings to a procurement cart.');
                    return;
                }
                toast.error(err.message);
                return;
            }
            toast.error('Unable to add listing to cart. Please try again.');
        } finally {
            setIsAddingToCart(false);
        }
    };

    return (
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
            <Link
                href="/marketplace"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-foreground"
            >
                <ArrowLeft className="size-3.5" />
                <span>Back to Marketplace</span>
            </Link>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Media Gallery */}
                <div className="lg:col-span-6 space-y-3">
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-border bg-surface-secondary">
                        {activeImage ? (
                            <Image
                                src={activeImage}
                                alt={listing.title}
                                fill
                                sizes="(max-width: 1024px) 100vw, 50vw"
                                className="object-cover"
                            />
                        ) : (
                            <div className="flex h-full w-full items-center justify-center text-muted">
                                <Sprout className="size-10" />
                            </div>
                        )}
                    </div>

                    {listing.imageUrls.length > 1 ? (
                        <div className="flex gap-2 overflow-x-auto pb-1">
                            {listing.imageUrls.map((url, idx) => (
                                <button
                                    key={`${url}-${idx}`}
                                    type="button"
                                    onClick={() => setSelectedImageIdx(idx)}
                                    className={`relative size-16 shrink-0 overflow-hidden rounded border transition-all ${
                                        selectedImageIdx === idx
                                            ? 'border-accent ring-2 ring-accent/30'
                                            : 'border-border opacity-75 hover:opacity-100'
                                    }`}
                                >
                                    <Image
                                        src={url}
                                        alt={`${listing.title} preview ${idx + 1}`}
                                        fill
                                        sizes="64px"
                                        className="object-cover"
                                    />
                                </button>
                            ))}
                        </div>
                    ) : null}
                </div>

                {/* Purchase & Origin Details */}
                <div className="lg:col-span-6 space-y-5">
                    <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded bg-accent/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-accent">
                                {listing.category}
                            </span>
                            <StatusBadge status={listing.listingType} />
                            <StatusBadge status={listing.availability} />
                            {listing.organicCertified ? (
                                <StatusBadge
                                    status="APPROVED"
                                    label="Organic Certified"
                                    tone="success"
                                />
                            ) : null}
                        </div>

                        <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
                            {listing.title}
                        </h1>

                        {listing.botanicalName ? (
                            <p className="text-xs italic text-muted">
                                {listing.cropName} · {listing.botanicalName}
                            </p>
                        ) : null}

                        {listing.reviewsSummary.averageRating !== null ? (
                            <div className="flex items-center gap-2 text-xs">
                                <Star className="size-4 fill-amber-500 text-amber-500" />
                                <span className="font-bold text-foreground">
                                    {listing.reviewsSummary.averageRating.toFixed(1)}
                                </span>
                                <span className="text-muted">
                                    ({listing.reviewsSummary.totalReviews} reviews)
                                </span>
                            </div>
                        ) : null}
                    </div>

                    <p className="text-sm text-muted leading-relaxed">
                        {listing.description}
                    </p>

                    {/* Price & Stock Box */}
                    <Card variant="default" className="border border-border bg-surface">
                        <Card.Content className="p-5 space-y-4">
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <div>
                                    <span className="font-display text-3xl font-black text-foreground">
                                        {formatBdtMinor(listing.unitPrice.amountMinor, false)}
                                    </span>
                                    <span className="text-sm text-muted">
                                        {' '}
                                        / {listing.unit}
                                    </span>
                                </div>
                                <span className="text-xs font-semibold text-foreground">
                                    Available: {listing.availableQuantity.value}{' '}
                                    {listing.availableQuantity.unit}
                                </span>
                            </div>

                            {listing.expectedHarvestDate ? (
                                <div className="flex items-center gap-2 text-xs text-muted">
                                    <Calendar className="size-4 text-accent" />
                                    <span>
                                        Expected Harvest Date:{' '}
                                        <strong className="text-foreground">
                                            {listing.expectedHarvestDate}
                                        </strong>
                                    </span>
                                </div>
                            ) : null}

                            <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-2 border-t border-border/60">
                                <div className="flex items-center gap-1">
                                    <button
                                        type="button"
                                        disabled={isUnavailable || effectiveQty <= minOrder}
                                        onClick={() =>
                                            setQuantity(
                                                Math.max(minOrder, effectiveQty - step),
                                            )
                                        }
                                        aria-label="Decrease quantity"
                                        className="size-9 flex items-center justify-center rounded border border-border bg-background text-foreground disabled:opacity-40"
                                    >
                                        <Minus className="size-3.5" />
                                    </button>
                                    <input
                                        type="number"
                                        aria-label="Order quantity"
                                        disabled={isUnavailable}
                                        min={minOrder}
                                        max={Math.max(minOrder, availableNum)}
                                        value={effectiveQty}
                                        onChange={(e) => {
                                            const parsed = Number.parseInt(
                                                e.target.value,
                                                10,
                                            );
                                            if (Number.isFinite(parsed)) {
                                                setQuantity(parsed);
                                            }
                                        }}
                                        className="h-9 w-20 rounded border border-border bg-background text-center font-mono text-sm font-bold text-foreground disabled:opacity-40"
                                    />
                                    <button
                                        type="button"
                                        disabled={
                                            isUnavailable || effectiveQty + step > availableNum
                                        }
                                        onClick={() =>
                                            setQuantity(
                                                Math.min(availableNum, effectiveQty + step),
                                            )
                                        }
                                        aria-label="Increase quantity"
                                        className="size-9 flex items-center justify-center rounded border border-border bg-background text-foreground disabled:opacity-40"
                                    >
                                        <Plus className="size-3.5" />
                                    </button>
                                </div>

                                <Button
                                    variant="primary"
                                    size="md"
                                    isDisabled={isUnavailable || isAddingToCart}
                                    onPress={() => {
                                        void handleAddToCart();
                                    }}
                                    className="flex-1 bg-accent text-accent-foreground hover:bg-accent-hover font-semibold gap-2"
                                >
                                    <ShoppingBag className="size-4" />
                                    <span>
                                        {isAddingToCart
                                            ? 'Adding to Cart...'
                                            : isUnavailable
                                              ? 'Currently Unavailable'
                                              : listing.listingType === 'PREORDER'
                                                ? 'Reserve Pre-Order'
                                                : 'Add to Cart'}
                                    </span>
                                </Button>
                            </div>
                        </Card.Content>
                    </Card>

                    {/* Farm & Farmer Links */}
                    <div className="rounded-lg border border-border bg-surface-secondary/40 p-4 space-y-2 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <Link
                                href={`/farms/${listing.farm.id}`}
                                className="inline-flex items-center gap-1.5 font-semibold text-foreground hover:text-accent"
                            >
                                <Tractor className="size-4 text-accent" />
                                <span>{listing.farm.name}</span>
                            </Link>
                            {listing.farm.verified ? (
                                <span className="inline-flex items-center gap-1 text-success font-semibold">
                                    <ShieldCheck className="size-3.5" />
                                    Verified Farm
                                </span>
                            ) : null}
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-muted">
                            <span className="inline-flex items-center gap-1">
                                <MapPin className="size-3.5 text-accent" />
                                {listing.farm.location}
                            </span>
                            <Link
                                href={`/farmers/${listing.farmer.id}`}
                                className="text-accent font-medium hover:underline"
                            >
                                Farmer: {listing.farmer.name}
                            </Link>
                        </div>
                    </div>
                </div>
            </div>

            {/* Public Cultivation Progress & Customer Reviews */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card variant="default" className="border border-border bg-surface">
                    <Card.Header className="px-6 pt-5 pb-2">
                        <Card.Title className="font-display text-lg font-bold text-foreground">
                            Public Cultivation Progress
                        </Card.Title>
                        <Card.Description className="text-xs text-muted">
                            Verified public cultivation updates shared from the farm plot.
                        </Card.Description>
                    </Card.Header>
                    <Card.Content className="px-6 pb-6">
                        {listing.publicCultivationEvents.length === 0 ? (
                            <EmptyState
                                title="No public cultivation logs"
                                description="Public stage updates for this crop cycle will appear here."
                            />
                        ) : (
                            <ol className="space-y-3 text-xs">
                                {listing.publicCultivationEvents.map((ev) => (
                                    <li
                                        key={ev.id}
                                        className="rounded border border-border/60 bg-surface-secondary/30 p-3 space-y-1"
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <StatusBadge status={ev.stage} />
                                            <span className="text-muted">
                                                {ev.occurredAt}
                                            </span>
                                        </div>
                                        {ev.notes ? (
                                            <p className="text-foreground leading-relaxed pt-1">
                                                {ev.notes}
                                            </p>
                                        ) : null}
                                    </li>
                                ))}
                            </ol>
                        )}
                    </Card.Content>
                </Card>

                <Card variant="default" className="border border-border bg-surface">
                    <Card.Header className="px-6 pt-5 pb-2">
                        <Card.Title className="font-display text-lg font-bold text-foreground">
                            Customer Reviews ({listing.reviewsSummary.totalReviews})
                        </Card.Title>
                    </Card.Header>
                    <Card.Content className="px-6 pb-6">
                        {listing.reviews.length === 0 ? (
                            <EmptyState
                                title="No reviews yet"
                                description="Verified buyers can leave a review once an order is delivered."
                            />
                        ) : (
                            <div className="space-y-3 text-xs">
                                {listing.reviews.map((rev) => (
                                    <div
                                        key={rev.id}
                                        className="rounded border border-border/60 bg-surface-secondary/30 p-3 space-y-1"
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="font-semibold text-foreground">
                                                {rev.authorName}
                                            </span>
                                            <span className="text-muted">
                                                {rev.createdAt}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-0.5 text-amber-500">
                                            {Array.from({ length: rev.rating }).map(
                                                (_, i) => (
                                                    <Star
                                                        key={i}
                                                        className="size-3 fill-amber-500"
                                                    />
                                                ),
                                            )}
                                        </div>
                                        <p className="text-foreground/90">
                                            {rev.comment}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </Card.Content>
                </Card>
            </div>
        </main>
    );
}
