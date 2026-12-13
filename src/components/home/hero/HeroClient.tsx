'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useLocale } from '@/lib/i18n';

const examples = [
    { name: 'Tomatoes', image: '/crops/tomatoes.jpg', price: 65 },
    { name: 'Cauliflower', image: '/crops/cauliflower.jpg', price: 45 },
    { name: 'Rice', image: '/crops/rice.jpg', price: 52 },
    { name: 'Peppers', image: '/crops/bell-peppers.jpg', price: 110 },
];

export default function HeroClient() {
    const { locale } = useLocale();
    const [crop, setCrop] = useState(examples[0]);
    const [weight, setWeight] = useState(50);
    const number = new Intl.NumberFormat(locale === 'bn' ? 'bn-BD' : 'en-BD');

    return (
        <section className="harvest">
            <div className="harvest-copy">
                <h1>Buy from local farms</h1>
                <p>See what farmers across Bangladesh are growing. Buy available produce or place an order before harvest.</p>
                <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
                    <Link href="/marketplace" className="inline-flex min-h-12 items-center gap-4 rounded bg-accent px-5 font-semibold text-accent-foreground hover:bg-accent-hover">
                        Browse Marketplace <ArrowRight aria-hidden size={18} />
                    </Link>
                    <Link href="/farms" className="py-3 font-medium underline underline-offset-4">Find a farm</Link>
                </div>
                <details className="mt-7 text-sm">
                    <summary className="cursor-pointer font-semibold py-2">Estimate a bulk order</summary>
                    <label className="flex items-center justify-between gap-2" htmlFor="estimate-weight">
                        <span>Sample price</span>
                        <span>৳{number.format(crop.price)}/kg × {number.format(weight)} kg</span>
                    </label>
                    <input id="estimate-weight" type="range" min="20" max="500" step="5"
                        value={weight} onChange={e => setWeight(e.target.valueAsNumber)}
                        className="h-10 w-full accent-accent" />
                    <output className="block text-2xl font-semibold">৳{number.format(weight * crop.price)}</output>
                    <Link className="inline-block py-3 text-base underline" href={`/marketplace?q=${encodeURIComponent(crop.name)}`}>Check current prices</Link>
                </details>
            </div>
            <div className="harvest-photo">
                <div className="relative grow overflow-hidden">
                    <Image key={crop.image} src={crop.image} alt={crop.name} fill preload
                        sizes="(min-width: 800px) 55vw, 100vw" className="object-cover" />
                </div>
                <div className="harvest-picker">
                    {examples.map(item => (
                        <button key={item.name} type="button" aria-pressed={crop === item}
                            onClick={() => setCrop(item)}>{item.name}</button>
                    ))}
                </div>
            </div>
        </section>
    );
}
