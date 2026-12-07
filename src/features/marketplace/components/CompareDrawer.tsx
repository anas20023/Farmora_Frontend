'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@heroui/react';
import { GitCompareArrows, MapPin, ShieldCheck, Star, X } from 'lucide-react';
import type { ProductListing } from '@/types/marketplace';

interface CompareDrawerProps {
    items: ProductListing[];
    onRemove: (listingId: string) => void;
    onClear: () => void;
}

export function CompareDrawer({
    items,
    onRemove,
    onClear,
}: CompareDrawerProps) {
    const [isOpen, setIsOpen] = useState(false);

    if (items.length === 0) return null;

    return (
        <>
            {/* Compact Comparison Bar */}
            <aside
                aria-label="Product comparison bar"
                className="fixed bottom-6 left-4 sm:left-6 z-40 max-w-[calc(100vw-2rem)] rounded-lg border border-border bg-surface p-3 shadow-xl"
            >
                <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                        <GitCompareArrows className="size-4 text-accent" />
                        <span>Compare ({items.length}/3)</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                        {items.map((item) => (
                            <span
                                key={item.id}
                                className="inline-flex items-center gap-1 rounded border border-border bg-surface-secondary px-2 py-1 text-[11px] font-medium text-foreground max-w-[9rem]"
                            >
                                <span className="truncate">{item.title}</span>
                                <button
                                    type="button"
                                    onClick={() => onRemove(item.id)}
                                    aria-label={`Remove ${item.title} from comparison`}
                                    className="text-muted hover:text-foreground"
                                >
                                    <X className="size-3" />
                                </button>
                            </span>
                        ))}
                    </div>

                    <div className="flex items-center gap-2">
                        <Button
                            size="sm"
                            variant="primary"
                            isDisabled={items.length < 2}
                            onPress={() => setIsOpen(true)}
                            className="bg-accent text-accent-foreground hover:bg-accent-hover text-xs font-semibold"
                        >
                            Compare Side-by-Side
                        </Button>
                        <button
                            type="button"
                            onClick={onClear}
                            className="text-xs text-muted hover:text-foreground px-1.5 py-1"
                        >
                            Clear
                        </button>
                    </div>
                </div>
            </aside>

            {/* Side-by-Side Comparison Modal */}
            {isOpen ? (
                <div
                    role="presentation"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            setIsOpen(false);
                        }
                    }}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
                >
                    <section
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="compare-modal-title"
                        className="max-h-[90svh] w-full max-w-5xl overflow-auto rounded-lg border border-border bg-surface p-6 text-foreground shadow-2xl"
                    >
                        <div className="flex items-center justify-between pb-4 border-b border-border">
                            <div className="flex items-center gap-2">
                                <GitCompareArrows className="size-5 text-accent" />
                                <h2
                                    id="compare-modal-title"
                                    className="font-display text-lg font-bold"
                                >
                                    Side-by-Side Listing Comparison
                                </h2>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsOpen(false)}
                                aria-label="Close comparison dialog"
                                className="rounded p-1 text-muted hover:text-foreground"
                            >
                                <X className="size-5" />
                            </button>
                        </div>

                        <div className="mt-4 overflow-x-auto">
                            <table className="w-full min-w-[640px] text-left text-xs">
                                <thead>
                                    <tr className="border-b border-border">
                                        <th className="py-3 pr-4 font-semibold text-muted w-40">
                                            Attribute
                                        </th>
                                        {items.map((item) => {
                                            const img =
                                                item.images.find((i) => i.isPrimary) ??
                                                item.images[0];
                                            return (
                                                <th
                                                    key={item.id}
                                                    className="py-3 px-3 align-top"
                                                >
                                                    <div className="space-y-2">
                                                        {img ? (
                                                            <div className="relative h-24 w-full overflow-hidden rounded border border-border bg-surface-secondary">
                                                                <Image
                                                                    src={img.url}
                                                                    alt={item.title}
                                                                    fill
                                                                    sizes="240px"
                                                                    className="object-cover"
                                                                />
                                                            </div>
                                                        ) : null}
                                                        <Link
                                                            href={`/marketplace/${item.id}`}
                                                            onClick={() => setIsOpen(false)}
                                                            className="font-display text-sm font-bold text-foreground hover:text-accent block"
                                                        >
                                                            {item.title}
                                                        </Link>
                                                    </div>
                                                </th>
                                            );
                                        })}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border/60">
                                    <tr>
                                        <td className="py-3 pr-4 font-semibold text-muted">
                                            Unit Price
                                        </td>
                                        {items.map((item) => (
                                            <td
                                                key={item.id}
                                                className="py-3 px-3 font-mono text-sm font-bold text-accent"
                                            >
                                                {item.currency}
                                                {item.pricePerUnit} {item.unit}
                                            </td>
                                        ))}
                                    </tr>
                                    <tr>
                                        <td className="py-3 pr-4 font-semibold text-muted">
                                            Availability
                                        </td>
                                        {items.map((item) => (
                                            <td key={item.id} className="py-3 px-3">
                                                <span className="font-semibold">
                                                    {item.listingType === 'PRE_ORDER'
                                                        ? 'Pre-Order'
                                                        : 'In Stock'}
                                                </span>{' '}
                                                ({item.availableQuantity.toLocaleString()}{' '}
                                                {item.unit.replace('/', '')})
                                            </td>
                                        ))}
                                    </tr>
                                    <tr>
                                        <td className="py-3 pr-4 font-semibold text-muted">
                                            Farm & District
                                        </td>
                                        {items.map((item) => (
                                            <td key={item.id} className="py-3 px-3">
                                                <div className="font-medium text-foreground">
                                                    {item.farm.name}
                                                </div>
                                                <div className="inline-flex items-center gap-1 text-muted mt-0.5">
                                                    <MapPin className="size-3 text-accent" />
                                                    {item.farm.district}
                                                </div>
                                            </td>
                                        ))}
                                    </tr>
                                    <tr>
                                        <td className="py-3 pr-4 font-semibold text-muted">
                                            Farmer Rating
                                        </td>
                                        {items.map((item) => (
                                            <td key={item.id} className="py-3 px-3">
                                                <span className="inline-flex items-center gap-1 font-semibold">
                                                    <Star className="size-3.5 fill-amber-500 text-amber-500" />
                                                    {item.averageRating.toFixed(1)} (
                                                    {item.totalReviews})
                                                </span>
                                            </td>
                                        ))}
                                    </tr>
                                    <tr>
                                        <td className="py-3 pr-4 font-semibold text-muted">
                                            Harvest Window
                                        </td>
                                        {items.map((item) => (
                                            <td key={item.id} className="py-3 px-3">
                                                {item.harvestDate}
                                            </td>
                                        ))}
                                    </tr>
                                    <tr>
                                        <td className="py-3 pr-4 font-semibold text-muted">
                                            Certifications
                                        </td>
                                        {items.map((item) => (
                                            <td key={item.id} className="py-3 px-3">
                                                <div className="flex flex-wrap gap-1">
                                                    {item.organicCertified ||
                                                    item.farm.organicCertified ? (
                                                        <span className="inline-flex items-center gap-1 rounded bg-success/10 text-success px-2 py-0.5 text-[11px] font-semibold">
                                                            <ShieldCheck className="size-3" />
                                                            Organic
                                                        </span>
                                                    ) : (
                                                        <span className="text-muted">
                                                            Conventional GAP
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                        ))}
                                    </tr>
                                    <tr>
                                        <td className="py-3 pr-4 font-semibold text-muted">
                                            Grade & Min Order
                                        </td>
                                        {items.map((item) => (
                                            <td key={item.id} className="py-3 px-3">
                                                {item.specs?.grade ?? 'Grade A'} · Min{' '}
                                                {item.minOrderQuantity}{' '}
                                                {item.unit.replace('/', '')}
                                            </td>
                                        ))}
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </section>
                </div>
            ) : null}
        </>
    );
}
