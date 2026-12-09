'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Loader2, Sparkles } from 'lucide-react';
import {
    getCustomerRecommendations,
    type CustomerRecommendationItem,
} from '@/features/agri-ai';

export default function BuyerSavedPage() {
    const [items, setItems] = useState<CustomerRecommendationItem[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const controller = new AbortController();
        getCustomerRecommendations({ limit: 12, explain: true }, controller.signal)
            .then((res) => setItems(res.items))
            .catch(() => setItems([]))
            .finally(() => setLoading(false));
        return () => controller.abort();
    }, []);

    return (
        <div className="space-y-6">
            <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent">
                    <Sparkles className="size-4" />
                    <span>RECOMMENDED &amp; SAVED CROPS</span>
                </div>
                <h1 className="mt-1 font-display text-2xl font-bold text-foreground">
                    Saved &amp; Recommended Listings
                </h1>
                <p className="text-xs text-muted">
                    Tailored marketplace listings based on your preferences and sourcing history.
                </p>
            </div>

            {loading ? (
                <div className="flex items-center justify-center gap-2 py-12 text-xs text-muted">
                    <Loader2 className="size-4 animate-spin" />
                    <span>Loading recommendations...</span>
                </div>
            ) : items.length === 0 ? (
                <div className="rounded border border-border bg-surface p-8 text-center text-xs text-muted space-y-2">
                    <p>No personalized listings available yet.</p>
                    <Link
                        href="/marketplace"
                        className="inline-flex items-center gap-1 text-accent font-semibold hover:underline"
                    >
                        <span>Browse Marketplace</span>
                        <ArrowUpRight className="size-3" />
                    </Link>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {items.map((item, idx) => {
                        const id = item.listingId ?? item.id;
                        return (
                            <div
                                key={id ?? idx}
                                className="rounded border border-border bg-surface p-4 flex flex-col justify-between space-y-3 text-xs"
                            >
                                <div className="space-y-1">
                                    <div className="font-bold text-sm text-foreground">
                                        {item.title}
                                    </div>
                                    {item.farmName && (
                                        <div className="text-muted">
                                            {item.farmName}
                                            {item.locationName ? ` · ${item.locationName}` : ''}
                                        </div>
                                    )}
                                    {item.pricePerUnit !== undefined && (
                                        <div className="font-semibold text-accent">
                                            ৳{item.pricePerUnit} / {item.unit || 'kg'}
                                        </div>
                                    )}
                                    {item.explanation && (
                                        <p className="text-muted pt-1">{item.explanation}</p>
                                    )}
                                </div>
                                {id && (
                                    <Link
                                        href={`/marketplace/${encodeURIComponent(id)}`}
                                        className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
                                    >
                                        <span>Inspect Listing</span>
                                        <ArrowUpRight className="size-3.5" />
                                    </Link>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
