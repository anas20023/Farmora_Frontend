'use client';

import { ArrowUpRight } from 'lucide-react';
import { useLocale } from '@/lib/i18n';

const market = 'https://market.dam.gov.bd';
const resources = {
    daily: { label: 'Daily market prices', href: market + '/market_daily_price_report', en: market + '/market_daily_price_report?L=E' },
    local: { label: 'Retail prices by upazila', href: market + '/subdistrict_retail_price_report' },
    weekly: { label: 'Weekly prices by commodity', href: market + '/commodity_wise_weekly_report' },
    weather: { label: 'Agricultural weather bulletin', href: 'https://www.bamis.gov.bd/bn/bulletin/nation/current/', en: 'https://www.bamis.gov.bd/en/bulletin/nation/current/' },
    extension: { label: 'Department of Agricultural Extension', href: 'https://dae.gov.bd/' },
    information: { label: 'Agriculture Information Service', href: 'https://ais.gov.bd/' },
};

export default function AgricultureLink({ resource }: { resource: keyof typeof resources }) {
    const { locale } = useLocale();
    const link = resources[resource];
    return (
        <a href={locale === 'en' && 'en' in link ? link.en : link.href}
            target="_blank" rel="noopener noreferrer"
            className="inline-flex min-h-10 items-center gap-1.5 underline-offset-4 hover:underline">
            <span>{link.label}</span>
            <ArrowUpRight size={15} aria-hidden className="shrink-0" />
            <span className="sr-only">Opens in a new tab</span>
        </a>
    );
}
