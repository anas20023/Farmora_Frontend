'use client';

import { useLocale } from '@/lib/i18n';

export default function LanguageSwitch() {
    const { locale, toggleLocale } = useLocale();
    const english = locale === 'en';
    return (
        <button type="button" translate="no" onClick={toggleLocale}
            className="min-h-9 rounded px-2 text-sm font-semibold text-foreground hover:bg-surface-secondary focus-visible:outline-2"
            lang={english ? 'bn' : 'en'}>
            {english ? 'বাংলা' : 'English'}
        </button>
    );
}
